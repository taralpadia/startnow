// Web push notifications. VAPID keys are generated once and saved in the database,
// so there is nothing to configure by hand.
const webpush = require('web-push');
const { q, getSetting, setSetting } = require('./db');

let ready = false;
let publicKey = null;

async function initPush() {
  let keys = null;
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    keys = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  } else {
    keys = await getSetting('vapid');
    if (!keys) {
      keys = webpush.generateVAPIDKeys();
      await setSetting('vapid', keys);
    }
  }
  const contact = process.env.MAIL_FROM ? `mailto:${process.env.MAIL_FROM}` : 'mailto:admin@startnow.app';
  webpush.setVapidDetails(contact, keys.publicKey, keys.privateKey);
  publicKey = keys.publicKey;
  ready = true;
}

function getPublicKey() { return publicKey; }

async function pushToUser(userId, payload) {
  if (!ready) return;
  const subs = await q('SELECT id, endpoint, keys FROM push_subs WHERE user_id=$1', [userId]);
  await Promise.all(subs.rows.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(payload), { TTL: 60 * 60 * 12 });
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) {
        await q('DELETE FROM push_subs WHERE id=$1', [s.id]);
      } else {
        console.warn('push failed', e.statusCode || e.message);
      }
    }
  }));
}

// Save an in-app notification (queued for offline users) and send a system push.
// event_key makes each event show only once per person.
async function notify(userId, { kind = 'info', title, body = '', link = null, level = 'small', eventKey = null }) {
  const r = await q(
    `INSERT INTO notifications(user_id, kind, title, body, link, level, event_key)
     VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (user_id, event_key) DO NOTHING RETURNING id`,
    [userId, kind, title, body, link, level, eventKey]
  );
  if (r.rowCount === 0) return false;
  await pushToUser(userId, { title, body, link: link || '/#dashboard', tag: eventKey || `n${r.rows[0].id}` });
  return true;
}

module.exports = { initPush, getPublicKey, pushToUser, notify };
