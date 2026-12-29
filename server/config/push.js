const webpush = require('web-push');
const pool = require('./db');

const ready = !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
if (ready) {
  webpush.setVapidDetails('mailto:alhassansaeed2005@gmail.com',
    process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
}

pool.query(`CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint TEXT PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  subscription JSONB NOT NULL)`).catch(e => console.error(e.message));

async function sendPush(userId, body, url) {
  if (!ready) return;
  const subs = await pool.query('SELECT * FROM push_subscriptions WHERE user_id=$1', [userId]);
  for (const s of subs.rows) {
    try {
      await webpush.sendNotification(s.subscription, JSON.stringify({ body, url }));
    } catch (err) {
      if ([404, 410].includes(err.statusCode)) {
        await pool.query('DELETE FROM push_subscriptions WHERE endpoint=$1', [s.endpoint]);
      }
    }
  }
}

module.exports = { sendPush };