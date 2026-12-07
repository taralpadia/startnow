// Study Together: group goals (shared or divided), invites by email with a
// Google Calendar link + .ics file, and group notifications.
const express = require('express');
const { q } = require('./db');
const { notify } = require('./push');
const { sendGroupInvite, googleCalendarLink } = require('./mail');
const { zonedToUtc, safeTz } = require('./time');

const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normEmail = (e) => str(e, 200).toLowerCase();

async function groupsForUser(uid) {
  const gs = await q(`
    SELECT g.* FROM groups g JOIN group_members m ON m.group_id = g.id
    WHERE m.user_id = $1 ORDER BY g.created_at DESC`, [uid]);
  if (!gs.rows.length) return [];
  const ids = gs.rows.map((g) => g.id);
  const [members, tasks] = await Promise.all([
    q(`SELECT m.group_id, m.email, m.user_id, m.role, m.finished_at, m.invite_status, u.name
       FROM group_members m LEFT JOIN users u ON u.id = m.user_id
       WHERE m.group_id = ANY($1::int[]) ORDER BY m.role DESC, m.id`, [ids]),
    q('SELECT id, group_id, title, assignee_email, completed_at FROM group_tasks WHERE group_id = ANY($1::int[]) ORDER BY id', [ids]),
  ]);
  return gs.rows.map((g) => ({
    id: g.id, name: g.name, type: g.type, goal: g.goal, session_at: g.session_at, duration_min: g.duration_min,
    completed_at: g.completed_at, created_at: g.created_at, isOwner: g.owner_id === uid,
    calendarLink: googleCalendarLink(g),
    members: members.rows.filter((m) => m.group_id === g.id).map((m) => ({
      email: m.email, name: m.name || m.email.split('@')[0], isMe: m.user_id === uid, joined: Boolean(m.user_id),
      role: m.role, finished_at: m.finished_at,
    })),
    tasks: tasks.rows.filter((t) => t.group_id === g.id),
  }));
}

async function memberOf(groupId, uid) {
  const r = await q(`SELECT g.*, m.email AS my_email, m.finished_at AS my_finished FROM groups g
    JOIN group_members m ON m.group_id=g.id AND m.user_id=$2 WHERE g.id=$1`, [groupId, uid]);
  return r.rows[0];
}

// Record a notice for yourself (already shown on screen, so it is marked seen).
async function selfNote(uid, title, body, eventKey, level = 'medium') {
  await q(`INSERT INTO notifications(user_id, kind, title, body, link, level, event_key, seen)
           VALUES ($1,'group',$2,$3,'/#together',$4,$5,true) ON CONFLICT (user_id, event_key) DO NOTHING`,
  [uid, title, body, level, eventKey]);
}
async function award(uid, key, label) {
  await q('INSERT INTO achievements(user_id,key,label) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [uid, key, label]);
}
async function joinedMembers(groupId) {
  return (await q('SELECT user_id, email FROM group_members WHERE group_id=$1 AND user_id IS NOT NULL', [groupId])).rows;
}

async function addMembersAndInvite(group, inviter, emails, parts = []) {
  const results = [];
  const allEmails = [inviter.email, ...emails];
  for (const email of emails) {
    if (email === inviter.email) continue;
    const u = (await q('SELECT id FROM users WHERE email=$1', [email])).rows[0];
    await q(`INSERT INTO group_members(group_id, user_id, email, role, invite_status)
             VALUES ($1,$2,$3,'member',$4) ON CONFLICT (group_id, email) DO NOTHING`,
    [group.id, u ? u.id : null, email, u ? 'joined' : 'pending']);
    if (u) {
      await notify(u.id, {
        kind: 'group', title: `🤝 ${inviter.name} added you to "${group.name}"`,
        body: group.goal, link: '/#together', eventKey: `invite-${group.id}-${u.id}`,
      });
    }
    const mail = await sendGroupInvite({
      group, inviterName: inviter.name, toEmail: email, hasAccount: Boolean(u),
      tz: inviter.tz, allEmails, parts,
    });
    results.push({ email, hasAccount: Boolean(u), emailSent: mail.ok, error: mail.ok ? null : mail.error });
  }
  return results;
}

// Create a group goal
router.post('/', wrap(async (req, res) => {
  const me = (await q('SELECT id, email, name, tz FROM users WHERE id=$1', [req.user.id])).rows[0];
  const name = str(req.body.name, 80);
  const goal = str(req.body.goal, 300);
  const type = req.body.type === 'divided' ? 'divided' : 'shared';
  if (!name || !goal) return res.status(400).json({ error: 'Add a group name and a goal.' });

  let emails = (Array.isArray(req.body.emails) ? req.body.emails : String(req.body.emails || '').split(/[\s,;]+/))
    .map(normEmail).filter((e) => EMAIL_RE.test(e) && e !== me.email);
  let parts = [];
  if (type === 'divided') {
    parts = (Array.isArray(req.body.parts) ? req.body.parts : [])
      .map((p) => ({ title: str(p.title, 200), assignee_email: normEmail(p.email) || me.email }))
      .filter((p) => p.title && EMAIL_RE.test(p.assignee_email)).slice(0, 20);
    if (!parts.length) return res.status(400).json({ error: 'Add at least one part and who will do it.' });
    for (const p of parts) if (p.assignee_email !== me.email) emails.push(p.assignee_email);
  }
  emails = [...new Set(emails)].slice(0, 20);
  if (!emails.length) return res.status(400).json({ error: "Add at least one friend's email." });

  let sessionAt = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(req.body.session_date || '')) {
    const t = /^\d{2}:\d{2}$/.test(req.body.session_time || '') ? req.body.session_time : '18:00';
    sessionAt = zonedToUtc(req.body.session_date, t, safeTz(me.tz));
  }
  const duration = Math.min(600, Math.max(15, parseInt(req.body.duration_min, 10) || 60));

  const g = (await q(`INSERT INTO groups(owner_id,name,type,goal,session_at,duration_min) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [me.id, name, type, goal, sessionAt, duration])).rows[0];
  await q(`INSERT INTO group_members(group_id,user_id,email,role,invite_status) VALUES ($1,$2,$3,'owner','joined')`, [g.id, me.id, me.email]);
  for (const p of parts) await q('INSERT INTO group_tasks(group_id,title,assignee_email) VALUES ($1,$2,$3)', [g.id, p.title, p.assignee_email]);

  const invites = await addMembersAndInvite(g, me, emails, parts);
  res.json({ id: g.id, invites });
}));

// Owner invites more people
router.post('/:id/invite', wrap(async (req, res) => {
  const g = await memberOf(req.params.id, req.user.id);
  if (!g || g.owner_id !== req.user.id) return res.status(403).json({ error: 'Only the group owner can invite.' });
  const me = (await q('SELECT id, email, name, tz FROM users WHERE id=$1', [req.user.id])).rows[0];
  const emails = [...new Set(String(req.body.emails || '').split(/[\s,;]+/).map(normEmail).filter((e) => EMAIL_RE.test(e) && e !== me.email))].slice(0, 20);
  if (!emails.length) return res.status(400).json({ error: 'Add an email.' });
  const parts = (await q('SELECT title, assignee_email FROM group_tasks WHERE group_id=$1', [g.id])).rows;
  res.json({ invites: await addMembersAndInvite(g, me, emails, parts) });
}));

// Owner resends an invite email
router.post('/:id/resend', wrap(async (req, res) => {
  const g = await memberOf(req.params.id, req.user.id);
  if (!g || g.owner_id !== req.user.id) return res.status(403).json({ error: 'Only the group owner can resend invites.' });
  const email = normEmail(req.body.email);
  const m = (await q('SELECT user_id FROM group_members WHERE group_id=$1 AND email=$2', [g.id, email])).rows[0];
  if (!m) return res.status(404).json({ error: 'That person is not in this group.' });
  const me = (await q('SELECT email, name, tz FROM users WHERE id=$1', [req.user.id])).rows[0];
  const all = (await q('SELECT email FROM group_members WHERE group_id=$1', [g.id])).rows.map((r) => r.email);
  const parts = (await q('SELECT title, assignee_email FROM group_tasks WHERE group_id=$1', [g.id])).rows;
  const r = await sendGroupInvite({ group: g, inviterName: me.name, toEmail: email, hasAccount: Boolean(m.user_id), tz: me.tz, allEmails: all, parts });
  res.json(r);
}));

async function teamComplete(g, finisherId) {
  const upd = await q('UPDATE groups SET completed_at=now() WHERE id=$1 AND completed_at IS NULL RETURNING id', [g.id]);
  if (!upd.rowCount) return;
  for (const m of await joinedMembers(g.id)) {
    await award(m.user_id, `team_goal_${g.id}`, `Team goal: ${g.name}`);
    await notify(m.user_id, {
      kind: 'group', level: 'big', title: 'TEAM GOAL ACHIEVED! Everyone made it! 🎉',
      body: `"${g.name}" is complete. Well done, all of you.`, link: '/#together', eventKey: `team-${g.id}`,
    });
  }
  // The person who finished last already sees the celebration on screen.
  if (finisherId) await q('UPDATE notifications SET seen=true WHERE user_id=$1 AND event_key=$2', [finisherId, `team-${g.id}`]);
}

// Shared goal: mark yourself finished
router.post('/:id/finish', wrap(async (req, res) => {
  const uid = req.user.id;
  const g = await memberOf(req.params.id, uid);
  if (!g) return res.status(404).json({ error: 'Group not found.' });
  if (g.type !== 'shared') return res.status(400).json({ error: 'Mark your part done instead.' });
  if (g.my_finished) return res.json({ ok: true });
  await q('UPDATE group_members SET finished_at=now() WHERE group_id=$1 AND user_id=$2', [g.id, uid]);
  const me = (await q('SELECT name FROM users WHERE id=$1', [uid])).rows[0];
  const members = await q('SELECT user_id, finished_at FROM group_members WHERE group_id=$1', [g.id]);
  const everyone = members.rows.every((m) => m.finished_at);
  for (const m of members.rows) {
    if (!m.user_id || m.user_id === uid) continue;
    await notify(m.user_id, { kind: 'group', title: `👏 ${me.name} finished "${g.name}"`, body: 'One more step for the team.', link: '/#together', eventKey: `fin-${g.id}-${uid}` });
  }
  await selfNote(uid, `You finished "${g.name}" 👏`, 'Your part of the shared goal is done.', `fin-${g.id}-${uid}`);
  let celebrate = { level: 'medium', title: 'You finished! 👏', body: everyone ? '' : "We'll let you know when everyone's done." };
  if (everyone) { await teamComplete(g, uid); celebrate = { level: 'big', title: 'TEAM GOAL ACHIEVED! Everyone made it! 🎉', body: g.name }; }
  res.json({ ok: true, celebrate });
}));

// Divided tasks: complete your assigned part
router.post('/:id/tasks/:taskId/complete', wrap(async (req, res) => {
  const uid = req.user.id;
  const g = await memberOf(req.params.id, uid);
  if (!g) return res.status(404).json({ error: 'Group not found.' });
  const t = (await q('SELECT * FROM group_tasks WHERE id=$1 AND group_id=$2', [req.params.taskId, g.id])).rows[0];
  if (!t) return res.status(404).json({ error: 'Part not found.' });
  if (t.assignee_email !== g.my_email) return res.status(403).json({ error: 'This part belongs to someone else.' });
  if (t.completed_at) return res.json({ ok: true });

  const doneBefore = Number((await q('SELECT count(*) FROM group_tasks WHERE group_id=$1 AND completed_at IS NOT NULL', [g.id])).rows[0].count);
  await q('UPDATE group_tasks SET completed_at=now() WHERE id=$1', [t.id]);
  const remaining = Number((await q('SELECT count(*) FROM group_tasks WHERE group_id=$1 AND completed_at IS NULL', [g.id])).rows[0].count);
  const me = (await q('SELECT name FROM users WHERE id=$1', [uid])).rows[0];
  await award(uid, 'part_done', 'Finished my part');

  let celebrate;
  if (doneBefore === 0) {
    await award(uid, 'first_finish', 'First to finish');
    celebrate = { level: 'big', title: "You're the first to finish! 🥇", body: `"${t.title}" is done. Your group can see the progress.` };
    await selfNote(uid, "You're the first to finish! 🥇", `${t.title} in "${g.name}"`, `part-${t.id}`, 'big');
  } else {
    const kind = ['Nice work, your part is done! 💪', 'Done and dusted! Your team is closer now. 🌟', 'Your part is in. Every piece matters. 🧩'];
    celebrate = { level: 'medium', title: kind[doneBefore % kind.length], body: t.title };
    await selfNote(uid, celebrate.title, `${t.title} in "${g.name}"`, `part-${t.id}`);
  }
  for (const m of await joinedMembers(g.id)) {
    if (m.user_id === uid) continue;
    await notify(m.user_id, {
      kind: 'group', title: `✅ ${me.name} finished their part in "${g.name}"`,
      body: remaining ? `${t.title} · ${remaining} part${remaining > 1 ? 's' : ''} left` : 'That was the last part!',
      link: '/#together', eventKey: `part-${t.id}`,
    });
  }
  if (remaining === 0) {
    await teamComplete(g, uid);
    celebrate = { level: 'big', title: 'TEAM GOAL ACHIEVED! Everyone made it! 🎉', body: g.name };
  }
  res.json({ ok: true, celebrate });
}));

router.post('/:id/leave', wrap(async (req, res) => {
  const g = await memberOf(req.params.id, req.user.id);
  if (!g) return res.status(404).json({ error: 'Group not found.' });
  if (g.owner_id === req.user.id) return res.status(400).json({ error: 'Owners can delete the group instead.' });
  await q('DELETE FROM group_members WHERE group_id=$1 AND user_id=$2', [g.id, req.user.id]);
  res.json({ ok: true });
}));

router.delete('/:id', wrap(async (req, res) => {
  const r = await q('DELETE FROM groups WHERE id=$1 AND owner_id=$2 RETURNING id', [req.params.id, req.user.id]);
  if (!r.rowCount) return res.status(403).json({ error: 'Only the owner can delete this group.' });
  res.json({ ok: true });
}));

module.exports = { router, groupsForUser };
