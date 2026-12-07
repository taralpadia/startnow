// Start Now: a calm study companion for college students.
require('./src/env');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const compression = require('compression');
const session = require('express-session');
const PgSession = require('connect-pg-simple')(session);

const { pool, migrate, setSetting } = require('./src/db');
const { setupAuth } = require('./src/auth');
const { initPush } = require('./src/push');
const { tick } = require('./src/reminders');
const api = require('./src/api');
const admin = require('./src/admin');

const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.RENDER);

async function main() {
  await migrate();
  await initPush();

  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(compression());

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  // Large JSON is only allowed for the admin backup restore.
  const smallJson = express.json({ limit: '1mb' });
  app.use((req, res, next) => (req.path === '/admin/api/import' ? next() : smallJson(req, res, next)));

  app.use(session({
    store: new PgSession({ pool, tableName: 'user_sessions', createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: isProd, maxAge: 30 * 24 * 3600 * 1000 },
  }));

  // Basic CSRF protection: state-changing API calls must be JSON (browsers can't send that cross-site without CORS).
  app.use(['/api', '/admin/api'], (req, res, next) => {
    // DELETE carries no body, and browsers can't send it cross-site without CORS approval, so it's safe.
    if (['GET', 'HEAD', 'OPTIONS', 'DELETE'].includes(req.method) || req.path.startsWith('/cron')) return next();
    if (!req.is('application/json')) return res.status(415).json({ error: 'JSON required.' });
    next();
  });

  setupAuth(app);

  // Free "cron": GitHub Actions calls this every ~10 minutes. It also wakes the free Render service.
  app.all('/api/cron/tick', async (req, res) => {
    const key = req.get('x-cron-key') || req.query.key;
    if (!process.env.CRON_SECRET || key !== process.env.CRON_SECRET) return res.status(403).json({ error: 'Bad key.' });
    await setSetting('last_external_tick', new Date().toISOString());
    res.json(await tick());
  });
  app.get('/healthz', (req, res) => res.json({ ok: true }));

  app.use('/api', api);
  app.use('/admin/api', admin);

  app.get('/admin', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(__dirname, 'public', 'admin.html')); });
  // Browsers re-check files on every visit (cheap with ETags), so a new deploy shows up immediately.
  app.use(express.static(path.join(__dirname, 'public'), {
    extensions: ['html'],
    setHeaders: (res, file) => {
      if (/\.(svg|png|webmanifest)$/.test(file)) res.setHeader('Cache-Control', 'public, max-age=86400');
      else res.setHeader('Cache-Control', 'no-cache');
    },
  }));
  app.get('*', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(__dirname, 'public', 'index.html')); });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  });

  app.listen(PORT, () => console.log(`Start Now running on port ${PORT}`));

  // Check reminders every minute while awake.
  setInterval(async () => {
    await tick();
    await setSetting('last_tick', new Date().toISOString()).catch(() => {});
  }, 60 * 1000);
}

main().catch((e) => {
  console.error('Failed to start:', e);
  process.exit(1);
});
