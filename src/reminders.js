// Reminder engine. tick() runs every minute while the server is awake, and is also
// called by the free GitHub Actions pinger (which wakes the free Render service).
const { q } = require('./db');
const { computeRemindAt, safeTz } = require('./time');
const { notify } = require('./push');

async function userCtx(userId) {
  const r = await q('SELECT tz, settings FROM users WHERE id=$1', [userId]);
  const u = r.rows[0];
  if (!u) return null;
  return { tz: safeTz(u.tz), lead: Number(u.settings?.lead ?? 60) };
}

// Recompute when a task should remind (call after create/edit).
async function refreshTaskReminder(taskId) {
  const t = (await q('SELECT * FROM tasks WHERE id=$1', [taskId])).rows[0];
  if (!t) return;
  const ctx = await userCtx(t.user_id);
  let remindAt = null;
  if (t.status === 'postponed' && t.snooze_at) remindAt = t.snooze_at;
  else if (t.status === 'todo') remindAt = computeRemindAt(t.due_date, t.due_time, ctx.lead, ctx.tz);
  await q('UPDATE tasks SET remind_at=$2, reminded=false WHERE id=$1', [taskId, remindAt]);
}

async function refreshGoalReminder(goalId) {
  const g = (await q('SELECT * FROM goals WHERE id=$1', [goalId])).rows[0];
  if (!g) return;
  const ctx = await userCtx(g.user_id);
  const remindAt = !g.achieved && g.target_date ? computeRemindAt(g.target_date, null, ctx.lead, ctx.tz) : null;
  await q('UPDATE goals SET remind_at=$2, reminded=false WHERE id=$1', [goalId, remindAt]);
}

// When the lead time or timezone changes, recompute every pending reminder for that person.
async function refreshAllForUser(userId) {
  const tasks = await q("SELECT id FROM tasks WHERE user_id=$1 AND status IN ('todo','postponed') AND reminded=false", [userId]);
  for (const t of tasks.rows) await refreshTaskReminder(t.id);
  const goals = await q('SELECT id FROM goals WHERE user_id=$1 AND achieved=false AND reminded=false', [userId]);
  for (const g of goals.rows) await refreshGoalReminder(g.id);
}

function leadText(lead) {
  return { 15: 'in 15 minutes', 60: 'in about an hour', 180: 'in about 3 hours', 1440: 'tomorrow' }[lead] || 'soon';
}

let running = false;
async function tick() {
  if (running) return { skipped: true };
  running = true;
  let sent = 0;
  try {
    // Claim due task reminders atomically so two ticks never double-send.
    const due = await q(`
      UPDATE tasks t SET reminded = true
      FROM users u
      WHERE t.user_id = u.id AND t.reminded = false AND t.remind_at IS NOT NULL AND t.remind_at <= now()
        AND t.status IN ('todo','postponed')
      RETURNING t.id, t.user_id, t.title, t.status, t.due_time, t.remind_at, u.settings`);
    for (const t of due.rows) {
      if (t.settings?.reminders === false) continue;
      if (t.status === 'postponed') {
        // The time they picked under "Later" has arrived: put it back on their list.
        await q("UPDATE tasks SET status='todo', snooze_at=NULL WHERE id=$1", [t.id]);
        // Re-arm the normal deadline reminder, unless it would fire within the next few minutes anyway.
        const full = (await q('SELECT due_date, due_time FROM tasks WHERE id=$1', [t.id])).rows[0];
        const ctx = await userCtx(t.user_id);
        const next = computeRemindAt(full.due_date, full.due_time, ctx.lead, ctx.tz);
        if (next && next.getTime() - Date.now() > 5 * 60000) {
          await q('UPDATE tasks SET remind_at=$2, reminded=false WHERE id=$1', [t.id, next]);
        }
        await notify(t.user_id, {
          kind: 'reminder', title: `⏰ Still waiting for you: ${t.title}`,
          body: "You asked us to remind you now. If it still feels big, try Break It Down.",
          link: '/#dashboard', eventKey: `snooze-${t.id}-${new Date(t.remind_at).getTime()}`,
        });
      } else {
        await notify(t.user_id, {
          kind: 'reminder', title: `⏰ Coming up: ${t.title}`,
          body: t.due_time ? `Due ${leadText(Number(t.settings?.lead ?? 60))} (at ${t.due_time}).` : 'This one is due today. One small step is enough to start.',
          link: '/#dashboard', eventKey: `task-${t.id}-${new Date(t.remind_at).getTime()}`,
        });
      }
      sent++;
    }

    const goals = await q(`
      UPDATE goals g SET reminded = true
      FROM users u
      WHERE g.user_id = u.id AND g.reminded = false AND g.remind_at IS NOT NULL AND g.remind_at <= now() AND g.achieved = false
      RETURNING g.id, g.user_id, g.text, g.target_date, g.remind_at, u.settings`);
    for (const g of goals.rows) {
      if (g.settings?.reminders === false) continue;
      await notify(g.user_id, {
        kind: 'reminder', title: `🎯 Goal check: ${g.text}`,
        body: `Your target date is ${g.target_date}. How close are you?`,
        link: '/#dashboard', eventKey: `goal-${g.id}-${new Date(g.remind_at).getTime()}`,
      });
      sent++;
    }
  } catch (e) {
    console.error('reminder tick failed', e);
  } finally {
    running = false;
  }
  return { sent };
}

module.exports = { tick, refreshTaskReminder, refreshGoalReminder, refreshAllForUser };
