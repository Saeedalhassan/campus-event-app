const { getAudienceUserIds, emailAudience } = require('../config/audience');
const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');
const { createNotification } = require('../config/notifier');

// Admin middleware
const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin only' });
  }
  next();
};

// GET STATS
router.get('/stats', auth, adminOnly, async (req, res) => {
  try {
    const users = await pool.query('SELECT COUNT(*) FROM users');
    const events = await pool.query('SELECT COUNT(*) FROM events');
    const rsvps = await pool.query('SELECT COUNT(*) FROM rsvps');
    const comments = await pool.query('SELECT COUNT(*) FROM comments');
    const pending = await pool.query("SELECT COUNT(*) FROM events WHERE status='pending'");
    const pendingStudents = await pool.query(
      "SELECT COUNT(*) FROM users WHERE verification_status='pending' AND role <> 'admin'"
    );
    const pendingOrganizers = await pool.query(
      "SELECT COUNT(*) FROM organizer_requests WHERE status='pending'"
    );
    res.json({
      totalUsers: parseInt(users.rows[0].count),
      totalEvents: parseInt(events.rows[0].count),
      totalRsvps: parseInt(rsvps.rows[0].count),
      totalComments: parseInt(comments.rows[0].count),
      pendingEvents: parseInt(pending.rows[0].count),
      pendingStudents: parseInt(pendingStudents.rows[0].count),
      pendingOrganizers: parseInt(pendingOrganizers.rows[0].count)
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET ALL USERS
router.get('/users', auth, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE USER
router.delete('/users/:id', auth, adminOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM comments WHERE user_id=$1', [req.params.id]);
    await pool.query('DELETE FROM rsvps WHERE user_id=$1', [req.params.id]);
    await pool.query('DELETE FROM rsvps WHERE event_id IN (SELECT id FROM events WHERE organizer_id=$1)', [req.params.id]);
    await pool.query('DELETE FROM comments WHERE event_id IN (SELECT id FROM events WHERE organizer_id=$1)', [req.params.id]);
    await pool.query('DELETE FROM events WHERE organizer_id=$1', [req.params.id]);
    await pool.query('DELETE FROM users WHERE id=$1', [req.params.id]);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET ALL EVENTS
router.get('/events', auth, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*, u.name as organizer_name 
       FROM events e 
       JOIN users u ON e.organizer_id = u.id 
       ORDER BY e.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE ANY EVENT
router.delete('/events/:id', auth, adminOnly, async (req, res) => {
  try {
    await pool.query('DELETE FROM comments WHERE event_id=$1', [req.params.id]);
    await pool.query('DELETE FROM rsvps WHERE event_id=$1', [req.params.id]);
    await pool.query('DELETE FROM events WHERE id=$1', [req.params.id]);
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CHANGE USER ROLE
router.put('/events/:id/approve', auth, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE events SET status='approved', rejection_reason=NULL 
       WHERE id=$1 RETURNING *`,
      [req.params.id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: 'Event not found' });
    }
    const event = result.rows[0];
    if (event.organizer_id) {
      await createNotification(
        event.organizer_id,
        `Your event "${event.title}" has been approved and is now live!`,
        `/events/${event.id}`
      );
    }
    emailAudience(event);
    res.json({ message: 'Event approved successfully' });
  } catch (err) {
    console.error('Approve error:', err);
    res.status(500).json({ message: err.message });
  }
});

// PENDING STUDENTS
router.get('/pending-students', auth, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, faculty, department, level, index_number, phone, created_at
       FROM users
       WHERE verification_status = 'pending' AND role <> 'admin'
       ORDER BY created_at ASC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// VERIFY STUDENT
router.put('/students/:id/verify', auth, adminOnly, async (req, res) => {
  try {
    await pool.query(
      "UPDATE users SET verification_status='verified', verification_reason=NULL WHERE id=$1",
      [req.params.id]
    );
    await createNotification(
      req.params.id,
      'Your account has been verified. You can now RSVP, comment and rate events.',
      '/'
    );
    res.json({ message: 'Student verified' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// REJECT STUDENT
router.put('/students/:id/reject', auth, adminOnly, async (req, res) => {
  const { reason } = req.body;
  try {
    await pool.query(
      "UPDATE users SET verification_status='rejected', verification_reason=$1 WHERE id=$2",
      [reason, req.params.id]
    );
    await createNotification(
      req.params.id,
      `Your verification was rejected. Reason: ${reason}`,
      '/complete-profile'
    );
    res.json({ message: 'Student rejected' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PENDING ORGANIZERS
router.get('/pending-organizers', auth, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.id AS request_id, r.body_type, r.body_value, r.note, r.created_at,
              u.id AS user_id, u.name, u.email, u.faculty, u.department, u.level,
              u.index_number, u.verification_status
       FROM organizer_requests r
       JOIN users u ON r.user_id = u.id
       WHERE r.status = 'pending'
       ORDER BY r.created_at ASC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// APPROVE ORGANIZER
router.put('/events/:id/approve', auth, adminOnly, async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE events SET status='approved', rejection_reason=NULL
       WHERE id=$1 RETURNING *`,
      [req.params.id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ message: 'Event not found' });
    }
    const event = result.rows[0];

    if (event.organizer_id) {
      await createNotification(
        event.organizer_id,
        `Your event "${event.title}" has been approved and is now live!`,
        `/events/${event.id}`
      );
    }

    // ALERT ONLY THE TARGETED AUDIENCE
    const ids = await getAudienceUserIds(event.audience_type, event.audience_value);
    for (const uid of ids) {
      if (uid !== event.organizer_id) {
        await createNotification(
          uid,
          `New event: "${event.title}"`,
          `/events/${event.id}`
        );
      }
    }

    res.json({ message: 'Event approved successfully' });
  } catch (err) {
    console.error('Approve error:', err);
    res.status(500).json({ message: err.message });
  }
});

// REJECT ORGANIZER
router.put('/organizers/:requestId/reject', auth, adminOnly, async (req, res) => {
  const { reason } = req.body;
  try {
    const reqResult = await pool.query(
      "UPDATE organizer_requests SET status='rejected', reason=$1 WHERE id=$2 RETURNING *",
      [reason, req.params.requestId]
    );
    const request = reqResult.rows[0];
    if (!request) return res.status(404).json({ message: 'Request not found' });

    await pool.query(
      "UPDATE users SET organizer_status='rejected' WHERE id=$1",
      [request.user_id]
    );
    await createNotification(
      request.user_id,
      `Your organizer request was rejected. Reason: ${reason}`,
      '/'
    );
    res.json({ message: 'Organizer rejected' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// APPROVE ORGANIZER
router.put('/organizers/:requestId/approve', auth, adminOnly, async (req, res) => {
  try {
    const reqResult = await pool.query(
      "UPDATE organizer_requests SET status='approved', reason=NULL WHERE id=$1 RETURNING *",
      [req.params.requestId]
    );
    const request = reqResult.rows[0];
    if (!request) return res.status(404).json({ message: 'Request not found' });

    await pool.query(
      "UPDATE users SET role='organizer', organizer_status='approved' WHERE id=$1",
      [request.user_id]
    );
    await createNotification(
      request.user_id,
      `You are now an approved organizer for ${request.body_value}. You can create events.`,
      '/dashboard'
    );
    res.json({ message: 'Organizer approved' });
  } catch (err) {
    console.error('Approve organizer error:', err);
    res.status(500).json({ message: err.message });
  }
});

// REJECT EVENT
router.put('/events/:id/reject', auth, adminOnly, async (req, res) => {
  const { reason } = req.body;
  try {
    const result = await pool.query(
      "UPDATE events SET status='rejected', rejection_reason=$1 WHERE id=$2 RETURNING *",
      [reason, req.params.id]
    );
    const event = result.rows[0];
    if (!event) return res.status(404).json({ message: 'Event not found' });

    if (event.organizer_id) {
      await createNotification(
        event.organizer_id,
        `Your event "${event.title}" was rejected. Reason: ${reason}`,
        '/dashboard'
      );
    }
    res.json({ message: 'Event rejected' });
  } catch (err) {
    console.error('Reject event error:', err);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;