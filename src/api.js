// Personal data API. Every query is scoped to the signed-in user (req.user.id),
// so one student can never read or change another student's data.
const express = require('express');
const { q } = require('./db');
const { requireUser } = require('./auth');
const { refreshTaskReminder, refreshGoalReminder, refreshAllForUser } = require('./reminders');
const { getPublicKey, notify } = require('./push');
const { breakdown } = require('./breakdown');
const { safeTz } = require('./time');
const groups = require('./groups');

const router = express.Router();
router.use(requireUser);

// ---- validation helpers ----
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);
const date = (v) => (DATE_RE.test(String(v || '')) ? String(v) : null);
const time = (v) => (TIME_RE.test(String(v || '')) ? String(v) : null);
const bad = (res, msg) => res.status(400).json({ error: msg });
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---- whole state for the signed-in student ----
router.get('/state', wrap(async (req, res) => {
  const uid = req.user.id;
  await q('UPDATE users SET last_seen=now() WHERE id=$1', [uid]);
  const [user, tasks, goals, checks, journal, sessions, partners, ach, notes] = await Promise.all([
    q('SELECT id, email, name, avatar, tz, settings, meta, age, college, course, study_year, profile_complete, created_at FROM users WHERE id=$1', [uid]),
    q('SELECT id, title, due_date, due_time, important, status, completed_at, celebrated, snooze_at, remind_at, reminded, created_at FROM tasks WHERE user_id=$1 ORDER BY due_date, due_time NULLS LAST, id', [uid]),
    q('SELECT id, text, target_date, achieved, achieved_at, created_at FROM goals WHERE user_id=$1 ORDER BY achieved, id', [uid]),
    q('SELECT id, day, energy, feelings, influences, motivation, focus, step FROM checkins WHERE user_id=$1 ORDER BY day', [uid]),
    q('SELECT id, day, type, text, created_at FROM journal WHERE user_id=$1 ORDER BY created_at DESC LIMIT 300', [uid]),
    q('SELECT id, day, minutes, interruptions, created_at FROM focus_sessions WHERE user_id=$1 ORDER BY created_at DESC LIMIT 300', [uid]),
    q('SELECT id, name, target, progress FROM partners WHERE user_id=$1 ORDER BY id', [uid]),
    q('SELECT key, label, created_at FROM achievements WHERE user_id=$1 ORDER BY created_at', [uid]),
    q('SELECT id, kind, title, body, link, level, seen, created_at FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 40', [uid]),
  ]);
  res.json({
    user: user.rows[0],
    tasks: tasks.rows, goals: goals.rows, checks: checks.rows, journal: journal.rows,
    sessions: sessions.rows, partners: partners.rows, achievements: ach.rows,
    notifications: notes.rows,
    groups: await groups.groupsForUser(uid),
    vapidPublicKey: getPublicKey(),
    aiEnabled: Boolean(process.env.GEMINI_API_KEY),
  });
}));

// ---- profile & settings ----
const STUDY_YEARS = ['1st year', '2nd year', '3rd year', '4th year', '5th year', 'Postgraduate', 'PhD', 'Other'];

router.patch('/me', wrap(async (req, res) => {
  const uid = req.user.id;
  const cur = (await q('SELECT name, age, college, course, study_year, tz, settings, meta FROM users WHERE id=$1', [uid])).rows[0];
  const b = req.body;
  const profile = { name: cur.name, age: cur.age, college: cur.college, course: cur.course, study_year: cur.study_year };
  if (b.name !== undefined) {
    profile.name = str(b.name, 80);
    if (profile.name.length < 2) return bad(res, 'Please enter your name.');
  }
  if (b.age !== undefined) {
    const age = parseInt(b.age, 10);
    if (!Number.isInteger(age) || age < 15 || age > 100) return bad(res, 'Please enter an age between 15 and 100.');
    profile.age = age;
  }
  if (b.college !== undefined) profile.college = str(b.college, 120) || null;
  if (b.course !== undefined) profile.course = str(b.course, 120) || null;
  if (b.study_year !== undefined) profile.study_year = STUDY_YEARS.includes(b.study_year) ? b.study_year : null;
  const complete = Boolean(profile.name && profile.name.length >= 2 && profile.age);

  const tz = b.tz ? safeTz(str(b.tz, 60)) : cur.tz;
  const settings = { ...cur.settings };
  if (b.settings) {
    const s = b.settings;
    if (s.celebrations !== undefined) settings.celebrations = Boolean(s.celebrations);
    if (s.reminders !== undefined) settings.reminders = Boolean(s.reminders);
    if (s.focusGoal !== undefined) settings.focusGoal = Math.min(600, Math.max(5, parseInt(s.focusGoal, 10) || 30));
    if (s.lead !== undefined && [15, 60, 180, 1440].includes(Number(s.lead))) settings.lead = Number(s.lead);
  }
  const meta = { ...cur.meta };
  if (b.meta && Array.isArray(b.meta.ms)) meta.ms = b.meta.ms.map((x) => str(x, 60)).slice(-200);
  await q(`UPDATE users SET name=$2, age=$3, college=$4, course=$5, study_year=$6, profile_complete=$7,
             tz=$8, settings=$9, meta=$10 WHERE id=$1`,
  [uid, profile.name, profile.age, profile.college, profile.course, profile.study_year, complete, tz, settings, meta]);
  if (tz !== cur.tz || settings.lead !== cur.settings.lead) await refreshAllForUser(uid);
  res.json({ ok: true, settings, meta, tz, ...profile, profile_complete: complete });
}));

// ---- tasks ----
async function ownTask(uid, id) {
  return (await q('SELECT * FROM tasks WHERE id=$1 AND user_id=$2', [id, uid])).rows[0];
}

router.post('/tasks', wrap(async (req, res) => {
  const title = str(req.body.title, 200);
  const due = date(req.body.due_date);
  if (!title || !due) return bad(res, 'Title and date are needed.');
  const r = await q('INSERT INTO tasks(user_id,title,due_date,due_time,important) VALUES ($1,$2,$3,$4,$5) RETURNING id',
    [req.user.id, title, due, time(req.body.due_time), Boolean(req.body.important)]);
  await refreshTaskReminder(r.rows[0].id);
  res.json({ id: r.rows[0].id });
}));

router.post('/tasks/bulk', wrap(async (req, res) => {
  const list = Array.isArray(req.body.tasks) ? req.body.tasks.slice(0, 10) : [];
  const ids = [];
  for (const t of list) {
    const title = str(t.title, 200);
    const due = date(t.due_date);
    if (!title || !due) continue;
    const r = await q('INSERT INTO tasks(user_id,title,due_date,due_time,important) VALUES ($1,$2,$3,$4,$5) RETURNING id',
      [req.user.id, title, due, time(t.due_time), Boolean(t.important)]);
    await refreshTaskReminder(r.rows[0].id);
    ids.push(r.rows[0].id);
  }
  res.json({ ids });
}));

router.patch('/tasks/:id', wrap(async (req, res) => {
  const t = await ownTask(req.user.id, req.params.id);
  if (!t) return res.status(404).json({ error: 'Task not found.' });
  const b = req.body;
  const upd = {};
  if (b.title !== undefined) { upd.title = str(b.title, 200); if (!upd.title) return bad(res, 'Title cannot be empty.'); }
  if (b.due_date !== undefined) { upd.due_date = date(b.due_date); if (!upd.due_date) return bad(res, 'Invalid date.'); }
  if (b.due_time !== undefined) upd.due_time = time(b.due_time);
  if (b.important !== undefined) upd.important = Boolean(b.important);
  if (b.celebrated !== undefined) upd.celebrated = Boolean(b.celebrated);
  if (b.status !== undefined) {
    if (!['todo', 'done', 'postponed'].includes(b.status)) return bad(res, 'Invalid status.');
    upd.status = b.status;
    upd.completed_at = b.status === 'done' ? new Date() : null;
    if (b.status === 'postponed') {
      const snooze = b.snooze_at ? new Date(b.snooze_at) : null;
      if (!snooze || isNaN(snooze)) return bad(res, 'Please choose when to remind you.');
      upd.snooze_at = snooze;
    } else {
      upd.snooze_at = null;
    }
  }
  const keys = Object.keys(upd);
  if (!keys.length) return res.json({ ok: true });
  const sets = keys.map((k, i) => `${k}=$${i + 3}`).join(', ');
  await q(`UPDATE tasks SET ${sets} WHERE id=$1 AND user_id=$2`, [t.id, req.user.id, ...keys.map((k) => upd[k])]);
  // Deadline, time or status changed: reset the reminder.
  if (['due_date', 'due_time', 'status'].some((k) => k in upd)) await refreshTaskReminder(t.id);
  res.json({ ok: true });
}));

router.delete('/tasks/:id', wrap(async (req, res) => {
  await q('DELETE FROM tasks WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
  res.json({ ok: true });
}));

// ---- goals ----
router.post('/goals', wrap(async (req, res) => {
  const text = str(req.body.text, 200);
  if (!text) return bad(res, 'Write your goal first.');
  const r = await q('INSERT INTO goals(user_id,text,target_date) VALUES ($1,$2,$3) RETURNING id', [req.user.id, text, date(req.body.target_date)]);
  await refreshGoalReminder(r.rows[0].id);
  res.json({ id: r.rows[0].id });
}));
router.patch('/goals/:id', wrap(async (req, res) => {
  const g = (await q('SELECT * FROM goals WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id])).rows[0];
  if (!g) return res.status(404).json({ error: 'Goal not found.' });
  const text = req.body.text !== undefined ? str(req.body.text, 200) || g.text : g.text;
  const target = req.body.target_date !== undefined ? date(req.body.target_date) : g.target_date;
  const achieved = req.body.achieved !== undefined ? Boolean(req.body.achieved) : g.achieved;
  await q('UPDATE goals SET text=$3, target_date=$4, achieved=$5, achieved_at=$6 WHERE id=$1 AND user_id=$2',
    [g.id, req.user.id, text, target, achieved, achieved ? (g.achieved_at || new Date()) : null]);
  await refreshGoalReminder(g.id);
  res.json({ ok: true });
}));
router.delete('/goals/:id', wrap(async (req, res) => {
  await q('DELETE FROM goals WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
  res.json({ ok: true });
}));

// ---- check-ins (one per day, editable) ----
router.put('/checkins/:day', wrap(async (req, res) => {
  const day = date(req.params.day);
  if (!day) return bad(res, 'Invalid day.');
  const b = req.body;
  const energy = Math.min(5, Math.max(1, parseInt(b.energy, 10) || 3));
  const arr = (v) => (Array.isArray(v) ? v.map((x) => str(x, 40)).filter(Boolean).slice(0, 20) : []);
  await q(`INSERT INTO checkins(user_id,day,energy,feelings,influences,motivation,focus,step)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT (user_id, day) DO UPDATE SET energy=EXCLUDED.energy, feelings=EXCLUDED.feelings,
             influences=EXCLUDED.influences, motivation=EXCLUDED.motivation, focus=EXCLUDED.focus, step=EXCLUDED.step`,
  [req.user.id, day, energy, arr(b.feelings), arr(b.influences), str(b.motivation, 40), str(b.focus, 40), str(b.step, 200)]);
  res.json({ ok: true });
}));

// ---- journal (wins, gratitude, reflections...) ----
const JOURNAL_TYPES = ['win', 'gratitude', 'learning', 'reflection', 'kindness', 'challenge', 'forward', 'letgo', 'progress', 'connection', 'strength', 'joy'];
router.post('/journal', wrap(async (req, res) => {
  const type = JOURNAL_TYPES.includes(req.body.type) ? req.body.type : 'reflection';
  const text = str(req.body.text, 1000);
  const day = date(req.body.day);
  if (!text || !day) return bad(res, 'Write something first.');
  const r = await q('INSERT INTO journal(user_id,day,type,text) VALUES ($1,$2,$3,$4) RETURNING id', [req.user.id, day, type, text]);
  res.json({ id: r.rows[0].id });
}));
router.delete('/journal/:id', wrap(async (req, res) => {
  await q('DELETE FROM journal WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
  res.json({ ok: true });
}));

// ---- focus sessions ----
router.post('/sessions', wrap(async (req, res) => {
  const day = date(req.body.day);
  const minutes = Math.min(600, Math.max(1, parseInt(req.body.minutes, 10) || 0));
  const interruptions = Math.min(500, Math.max(0, parseInt(req.body.interruptions, 10) || 0));
  if (!day) return bad(res, 'Invalid day.');
  await q('INSERT INTO focus_sessions(user_id,day,minutes,interruptions) VALUES ($1,$2,$3,$4)', [req.user.id, day, minutes, interruptions]);
  res.json({ ok: true });
}));

// ---- accountability partners ----
router.post('/partners', wrap(async (req, res) => {
  const name = str(req.body.name, 60);
  if (!name) return bad(res, 'Add a name.');
  const target = Math.min(100, Math.max(1, parseInt(req.body.target, 10) || 5));
  await q('INSERT INTO partners(user_id,name,target) VALUES ($1,$2,$3)', [req.user.id, name, target]);
  res.json({ ok: true });
}));
router.post('/partners/:id/plus', wrap(async (req, res) => {
  await q('UPDATE partners SET progress=LEAST(target, progress+1) WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
  res.json({ ok: true });
}));
router.delete('/partners/:id', wrap(async (req, res) => {
  await q('DELETE FROM partners WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
  res.json({ ok: true });
}));

// ---- achievements ----
router.post('/achievements', wrap(async (req, res) => {
  const key = str(req.body.key, 60);
  const label = str(req.body.label, 120);
  if (!/^[a-z0-9_:-]+$/i.test(key) || !label) return bad(res, 'Invalid achievement.');
  const r = await q('INSERT INTO achievements(user_id,key,label) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id', [req.user.id, key, label]);
  res.json({ added: r.rowCount > 0 });
}));

// ---- notifications ----
router.get('/notifications', wrap(async (req, res) => {
  const r = await q('SELECT id, kind, title, body, link, level, seen, created_at FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 40', [req.user.id]);
  res.json({ notifications: r.rows });
}));
router.post('/notifications/seen', wrap(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.map(Number).filter(Number.isInteger) : [];
  if (ids.length) await q('UPDATE notifications SET seen=true WHERE user_id=$1 AND id = ANY($2::int[])', [req.user.id, ids]);
  else if (req.body.all) await q('UPDATE notifications SET seen=true WHERE user_id=$1', [req.user.id]);
  res.json({ ok: true });
}));

// ---- push subscriptions ----
router.post('/push/subscribe', wrap(async (req, res) => {
  const s = req.body.subscription;
  if (!s || !s.endpoint || !s.keys || !s.keys.p256dh || !s.keys.auth) return bad(res, 'Invalid subscription.');
  await q(`INSERT INTO push_subs(user_id, endpoint, keys) VALUES ($1,$2,$3)
           ON CONFLICT (endpoint) DO UPDATE SET user_id=EXCLUDED.user_id, keys=EXCLUDED.keys`,
  [req.user.id, str(s.endpoint, 1000), { p256dh: str(s.keys.p256dh, 200), auth: str(s.keys.auth, 100) }]);
  res.json({ ok: true });
}));
router.post('/push/unsubscribe', wrap(async (req, res) => {
  await q('DELETE FROM push_subs WHERE user_id=$1 AND endpoint=$2', [req.user.id, str(req.body.endpoint, 1000)]);
  res.json({ ok: true });
}));
router.post('/push/test', wrap(async (req, res) => {
  await notify(req.user.id, { kind: 'reminder', title: '🔔 Reminders are working', body: "This is how we'll nudge you before a deadline.", eventKey: `test-${Date.now()}` });
  res.json({ ok: true });
}));

// ---- Break It Down (AI with a built-in fallback) ----
const bdUsage = new Map(); // userId -> [timestamps]
router.post('/breakdown', wrap(async (req, res) => {
  const task = str(req.body.task, 1000);
  if (task.length < 3) return bad(res, 'Describe the task in a few words.');
  const now = Date.now();
  const recent = (bdUsage.get(req.user.id) || []).filter((t) => now - t < 3600000);
  if (recent.length >= 20) return res.status(429).json({ error: "You've broken down a lot this hour. Try again a little later." });
  recent.push(now);
  bdUsage.set(req.user.id, recent);
  res.json(await breakdown(task, str(req.body.context, 500)));
}));

// ---- study groups ----
router.use('/groups', groups.router);

module.exports = router;
