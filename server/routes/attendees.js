const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

router.get('/:eventId', auth, async (req, res) => {
  try {
    const event = await pool.query('SELECT organizer_id FROM events WHERE id=$1', [req.params.eventId]);
    if (!event.rows[0]) return res.status(404).json({ message: 'Event not found' });
    if (req.user.role !== 'admin' && event.rows[0].organizer_id !== req.user.id) {
      return res.status(403).json({ message: 'Not allowed' });
    }
    const result = await pool.query(
      `SELECT u.name, u.index_number, u.faculty, u.department, u.level, r.status
       FROM rsvps r JOIN users u ON u.id = r.user_id
       WHERE r.event_id=$1 AND r.status IN ('going','maybe')
       ORDER BY u.name`,
      [req.params.eventId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;