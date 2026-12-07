// Admin panel API. Password protected (default password: "Taral Padia").
const express = require('express');
const crypto = require('crypto');
const { pool, q, getSetting } = require('./db');
const { notify } = require('./push');
const { sendEmail, mailConfigured } = require('./mail');
const { tick } = require('./reminders');
const { testAi, aiStatus } = require('./breakdown');

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Taral Padia';
const router = express.Router();
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);

// Tables in dependency order, used for backup and restore.
const TABLES = ['users', 'groups', 'group_members', 'group_tasks', 'tasks', 'goals', 'checkins', 'journal',
  'focus_sessions', 'partners', 'achievements', 'notifications', 'push_subs', 'email_log', 'app_settings'];

// Simple brute-force protection: 8 tries per 15 minutes per IP.
const attempts = new Map();
function tooMany(ip) {
  const now = Date.now();
  const list = (attempts.get(ip) || []).filter((t) => now - t < 15 * 60000);
  attempts.set(ip, list);
  return list.length >= 8;
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

router.post('/login', (req, res) => {
  const ip = req.ip;
  if (tooMany(ip)) return res.status(429).json({ error: 'Too many attempts. Try again in 15 minutes.' });
  if (!safeEqual(req.body.password || '', ADMIN_PASSWORD)) {
    attempts.get(ip).push(Date.now());
    return res.status(401).json({ error: 'Wrong password.' });
  }
  req.session.admin = true;
  res.json({ ok: true });
});
router.post('/logout', (req, res) => { req.session.admin = false; res.json({ ok: true }); });
router.get('/me', (req, res) => res.json({ admin: Boolean(req.session.admin) }));

router.use((req, res, next) => (req.session.admin ? next() : res.status(401).json({ error: 'Admin login required.' })));

router.get('/overview', wrap(async (req, res) => {
  const r = await q(`SELECT
    (SELECT count(*) FROM users) AS users,
    (SELECT count(*) FROM users WHERE last_seen > now() - interval '7 days') AS active7,
    (SELECT count(*) FROM users WHERE created_at > now() - interval '7 days') AS new7,
    (SELECT round(avg(age)) FROM users WHERE age IS NOT NULL) AS avg_age,
    (SELECT count(*) FROM tasks) AS tasks,
    (SELECT count(*) FROM tasks WHERE status='done') AS tasks_done,
    (SELECT count(*) FROM tasks WHERE status='postponed') AS tasks_postponed,
    (SELECT count(*) FROM checkins) AS checkins,
    (SELECT COALESCE(sum(minutes),0) FROM focus_sessions) AS focus_minutes,
    (SELECT count(*) FROM journal) AS journal,
    (SELECT count(*) FROM groups) AS groups,
    (SELECT count(*) FROM email_log WHERE status='sent') AS emails_sent,
    (SELECT count(*) FROM push_subs) AS push_devices`);
  const daily = await q(`SELECT d::date AS day,
      (SELECT count(*) FROM tasks t WHERE t.completed_at::date = d::date) AS done,
      (SELECT count(*) FROM checkins c WHERE c.day = d::date) AS checkins,
      (SELECT COALESCE(sum(minutes),0) FROM focus_sessions s WHERE s.day = d::date) AS focus
    FROM generate_series(current_date - 13, current_date, interval '1 day') d ORDER BY d`);
  const feelings = await q(`SELECT f AS name, count(*) FROM checkins, unnest(feelings) f
    WHERE day > current_date - 30 GROUP BY f ORDER BY count(*) DESC LIMIT 14`);
  res.json({ totals: r.rows[0], daily: daily.rows, feelings: feelings.rows });
}));

router.get('/users', wrap(async (req, res) => {
  const r = await q(`SELECT u.id, u.email, u.name, u.avatar, u.age, u.college, u.course, u.study_year, u.profile_complete, u.created_at, u.last_seen,
      (SELECT count(*) FROM tasks t WHERE t.user_id=u.id) AS tasks,
      (SELECT count(*) FROM tasks t WHERE t.user_id=u.id AND t.status='done') AS done,
      (SELECT count(*) FROM tasks t WHERE t.user_id=u.id AND t.status='postponed') AS postponed,
      (SELECT count(*) FROM checkins c WHERE c.user_id=u.id) AS checkins,
      (SELECT COALESCE(sum(minutes),0) FROM focus_sessions s WHERE s.user_id=u.id) AS focus_minutes,
      (SELECT count(*) FROM group_members m WHERE m.user_id=u.id) AS groups,
      (SELECT count(DISTINCT d) FROM (
          SELECT completed_at::date d FROM tasks WHERE user_id=u.id AND completed_at > now()-interval '7 days'
          UNION SELECT day FROM checkins WHERE user_id=u.id AND day > current_date-7
          UNION SELECT day FROM focus_sessions WHERE user_id=u.id AND day > current_date-7) x) AS active_days
    FROM users u ORDER BY u.last_seen DESC`);
  res.json({ users: r.rows });
}));

router.get('/users/:id', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const [user, tasks, goals, checks, journal, sessions, partners, ach, groups, notes] = await Promise.all([
    q('SELECT id, email, name, avatar, age, college, course, study_year, profile_complete, tz, settings, created_at, last_seen FROM users WHERE id=$1', [id]),
    q('SELECT * FROM tasks WHERE user_id=$1 ORDER BY due_date DESC, id DESC', [id]),
    q('SELECT * FROM goals WHERE user_id=$1 ORDER BY id DESC', [id]),
    q('SELECT * FROM checkins WHERE user_id=$1 ORDER BY day DESC', [id]),
    q('SELECT * FROM journal WHERE user_id=$1 ORDER BY created_at DESC', [id]),
    q('SELECT * FROM focus_sessions WHERE user_id=$1 ORDER BY created_at DESC', [id]),
    q('SELECT * FROM partners WHERE user_id=$1', [id]),
    q('SELECT * FROM achievements WHERE user_id=$1 ORDER BY created_at', [id]),
    q(`SELECT g.id, g.name, g.type, g.goal, g.completed_at, m.role, m.finished_at FROM groups g
       JOIN group_members m ON m.group_id=g.id WHERE m.user_id=$1`, [id]),
    q('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50', [id]),
  ]);
  if (!user.rows[0]) return res.status(404).json({ error: 'User not found.' });
  res.json({
    user: user.rows[0], tasks: tasks.rows, goals: goals.rows, checks: checks.rows, journal: journal.rows,
    sessions: sessions.rows, partners: partners.rows, achievements: ach.rows, groups: groups.rows, notifications: notes.rows,
  });
}));

router.delete('/users/:id', wrap(async (req, res) => {
  await q('DELETE FROM users WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

router.post('/users/:id/notify', wrap(async (req, res) => {
  const title = str(req.body.title, 120);
  if (!title) return res.status(400).json({ error: 'Add a title.' });
  await notify(Number(req.params.id), { kind: 'admin', title, body: str(req.body.body, 500), eventKey: `admin-${Date.now()}` });
  res.json({ ok: true });
}));

router.post('/broadcast', wrap(async (req, res) => {
  const title = str(req.body.title, 120);
  if (!title) return res.status(400).json({ error: 'Add a title.' });
  const users = await q('SELECT id FROM users');
  const key = `broadcast-${Date.now()}`;
  for (const u of users.rows) await notify(u.id, { kind: 'admin', title, body: str(req.body.body, 500), eventKey: key });
  res.json({ ok: true, sent: users.rowCount });
}));

router.get('/groups', wrap(async (req, res) => {
  const r = await q(`SELECT g.*, u.email AS owner_email, u.name AS owner_name,
      (SELECT json_agg(json_build_object('email', m.email, 'joined', m.user_id IS NOT NULL, 'role', m.role, 'finished_at', m.finished_at) ORDER BY m.id)
         FROM group_members m WHERE m.group_id=g.id) AS members,
      (SELECT json_agg(json_build_object('title', t.title, 'assignee', t.assignee_email, 'completed_at', t.completed_at) ORDER BY t.id)
         FROM group_tasks t WHERE t.group_id=g.id) AS parts
    FROM groups g JOIN users u ON u.id=g.owner_id ORDER BY g.created_at DESC`);
  res.json({ groups: r.rows });
}));
router.delete('/groups/:id', wrap(async (req, res) => {
  await q('DELETE FROM groups WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
}));

router.get('/emails', wrap(async (req, res) => {
  const r = await q('SELECT * FROM email_log ORDER BY created_at DESC LIMIT 200');
  res.json({ emails: r.rows });
}));

router.get('/system', wrap(async (req, res) => {
  const size = await q('SELECT pg_size_pretty(pg_database_size(current_database())) AS size, pg_database_size(current_database()) AS bytes');
  const first = await q('SELECT min(created_at) AS first FROM users');
  res.json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    email: mailConfigured(),
    ai: Boolean(process.env.GEMINI_API_KEY),
    aiStatus: aiStatus(),
    cronSecret: Boolean(process.env.CRON_SECRET),
    lastTick: await getSetting('last_tick'),
    lastExternalTick: await getSetting('last_external_tick'),
    dbSize: size.rows[0].size, dbBytes: Number(size.rows[0].bytes),
    firstUser: first.rows[0].first,
    defaultPassword: !process.env.ADMIN_PASSWORD,
  });
}));

router.post('/test-email', wrap(async (req, res) => {
  const to = str(req.body.to, 200);
  res.json(await sendEmail({ to, subject: 'Start Now test email ✅', html: '<p>Email from Start Now is working.</p>', text: 'Email from Start Now is working.', kind: 'test' }));
}));

router.post('/test-ai', wrap(async (req, res) => res.json(await testAi())));
router.post('/run-reminders', wrap(async (req, res) => res.json(await tick())));

// ---- backup & restore (move to a new free database before the old one expires) ----
router.get('/export', wrap(async (req, res) => {
  const data = { app: 'start-now', version: 1, exported_at: new Date().toISOString(), tables: {} };
  for (const t of TABLES) data.tables[t] = (await q(`SELECT * FROM ${t}`)).rows;
  res.setHeader('Content-Disposition', `attachment; filename="start-now-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(data);
}));

router.post('/import', express.json({ limit: '50mb' }), wrap(async (req, res) => {
  const data = req.body;
  if (!data || data.app !== 'start-now' || !data.tables) return res.status(400).json({ error: 'This does not look like a Start Now backup file.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`TRUNCATE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);
    const counts = {};
    for (const t of TABLES) {
      const rows = data.tables[t] || [];
      if (rows.length) await client.query(`INSERT INTO ${t} SELECT * FROM json_populate_recordset(null::${t}, $1)`, [JSON.stringify(rows)]);
      counts[t] = rows.length;
      if (t !== 'app_settings') {
        await client.query(`SELECT setval(pg_get_serial_sequence('${t}','id'), COALESCE((SELECT max(id) FROM ${t}), 0) + 1, false)`);
      }
    }
    await client.query('COMMIT');
    res.json({ ok: true, counts });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(400).json({ error: `Restore failed: ${e.message}` });
  } finally {
    client.release();
  }
}));

module.exports = router;
