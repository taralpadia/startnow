// Google sign-in (OAuth 2.0). New accounts are created on first sign-in.
const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const { q } = require('./db');
const { appUrl } = require('./mail');

async function upsertUser({ googleId, email, name, avatar }) {
  email = String(email).trim().toLowerCase();
  const r = await q(
    `INSERT INTO users(google_id, email, name, avatar)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT (email) DO UPDATE SET google_id = COALESCE(users.google_id, EXCLUDED.google_id),
       name = CASE WHEN users.name = '' THEN EXCLUDED.name ELSE users.name END,
       avatar = EXCLUDED.avatar, last_seen = now()
     RETURNING *`,
    [googleId, email, name || email.split('@')[0], avatar || null]
  );
  const user = r.rows[0];
  // Link any study-group invites that were sent to this email before they had an account.
  await q("UPDATE group_members SET user_id=$1, invite_status='joined' WHERE email=$2 AND (user_id IS NULL OR user_id=$1)", [user.id, email]);
  return user;
}

function setupAuth(app) {
  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id, done) => {
    try {
      const r = await q('SELECT id, email, name FROM users WHERE id=$1', [id]);
      done(null, r.rows[0] || false);
    } catch (e) { done(e); }
  });

  const hasGoogle = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  if (hasGoogle) {
    passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${appUrl()}/auth/google/callback`,
    }, async (_at, _rt, profile, done) => {
      try {
        const email = profile.emails && profile.emails[0] && profile.emails[0].value;
        if (!email) return done(null, false);
        const user = await upsertUser({
          googleId: profile.id, email, name: profile.displayName,
          avatar: profile.photos && profile.photos[0] && profile.photos[0].value,
        });
        done(null, user);
      } catch (e) { done(e); }
    }));
  }

  app.use(passport.initialize());
  app.use(passport.session());

  app.get('/auth/google', (req, res, next) => {
    if (!hasGoogle) return res.status(503).send('Google sign-in is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.');
    passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account' })(req, res, next);
  });
  app.get('/auth/google/callback',
    (req, res, next) => passport.authenticate('google', { failureRedirect: '/?login=failed' })(req, res, next),
    (req, res) => res.redirect('/#dashboard'));

  // Local testing only. Never set ALLOW_DEV_LOGIN on Render.
  if (process.env.ALLOW_DEV_LOGIN === 'true') {
    app.get('/auth/dev', async (req, res, next) => {
      const email = String(req.query.email || 'student@example.com');
      const user = await upsertUser({ googleId: null, email, name: req.query.name || email.split('@')[0] });
      req.login(user, (err) => (err ? next(err) : res.redirect('/#dashboard')));
    });
  }

  app.post('/auth/logout', (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      req.session.destroy(() => res.json({ ok: true }));
    });
  });
}

function requireUser(req, res, next) {
  if (req.user) return next();
  res.status(401).json({ error: 'Please sign in.' });
}

module.exports = { setupAuth, requireUser, upsertUser };
