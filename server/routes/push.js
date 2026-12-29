const router = require('express').Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

router.get('/key', (req, res) => res.json({ key: process.env.VAPID_PUBLIC_KEY }));

router.post('/subscribe', auth, async (req, res) => {
  try {
    await pool.query(
      `INSERT INTO push_subscriptions (endpoint, user_id, subscription) VALUES ($1,$2,$3)
       ON CONFLICT (endpoint) DO UPDATE SET user_id=$2, subscription=$3`,
      [req.body.endpoint, req.user.id, req.body]);
    res.json({ message: 'Subscribed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;