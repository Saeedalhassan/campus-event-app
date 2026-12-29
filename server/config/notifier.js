const pool = require('./db');

const createNotification = async (userId, message, link = null) => {
  try {
    await pool.query(
      'INSERT INTO notifications (user_id, message, link) VALUES ($1, $2, $3)',
      [userId, message, link]
    );
  } catch (err) {
    console.error('Notification error:', err.message);
  }
};

const { sendPush } = require('./push');
const saveNotification = module.exports.createNotification;
module.exports.createNotification = async (userId, message, link) => {
  await saveNotification(userId, message, link);
  const text = message.replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, '');
  sendPush(userId, text, link).catch(e => console.error('Push:', e.message));
};

module.exports = { createNotification };