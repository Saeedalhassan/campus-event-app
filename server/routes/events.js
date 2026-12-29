const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');
const { getAllowedScope } = require('../config/audience');

// GET ALL EVENTS - only approved events for public
router.get('/', async (req, res) => {
  const { category, search, location, date_from, date_to } = req.query;
  let query = `SELECT e.*, u.name as organizer_name 
               FROM events e 
               JOIN users u ON e.organizer_id = u.id 
               WHERE e.status = 'approved'`;
  const params = [];

  if (category) {
    params.push(category);
    query += ` AND e.category = $${params.length}`;
  }
  if (search) {
    params.push(`%${search}%`);
    query += ` AND (e.title ILIKE $${params.length} OR e.description ILIKE $${params.length})`;
  }
  if (location) {
    params.push(`%${location}%`);
    query += ` AND e.location ILIKE $${params.length}`;
  }
  if (date_from) {
    params.push(date_from);
    query += ` AND e.start_time >= $${params.length}`;
  }
  if (date_to) {
    params.push(date_to);
    query += ` AND e.start_time <= $${params.length}`;
  }

  query += ' ORDER BY e.start_time ASC';

  try {
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// WHAT CAN I TARGET?
router.get('/allowed-audiences', auth, async (req, res) => {
  try {
    const scope = await getAllowedScope(req.user.id, req.user.role);
    res.json(scope);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET MY EVENTS (organizer)
router.get('/my-events', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*, u.name as organizer_name 
       FROM events e 
       JOIN users u ON e.organizer_id = u.id 
       WHERE e.organizer_id = $1 
       ORDER BY e.created_at DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET SINGLE EVENT
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT e.*, u.name as organizer_name FROM events e JOIN users u ON e.organizer_id = u.id WHERE e.id = $1',
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ message: 'Event not found' });

    const userId = req.headers.authorization ?
      require('jsonwebtoken').verify(
        req.headers.authorization.split(' ')[1],
        process.env.JWT_SECRET
      ).id : null;

    await pool.query(
      'INSERT INTO event_views (event_id, user_id) VALUES ($1, $2)',
      [req.params.id, userId]
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE EVENT - approved organizers and admin only
router.post('/', auth, async (req, res) => {
  if (req.user.role === 'student') {
    return res.status(403).json({ message: 'Only approved organizers can create events' });
  }
  const { title, description, location, start_time, end_time, category, image_url,
    audience_type, audience_value } = req.body;
  try {
    let type = audience_type || 'campus';
    let value = audience_value || null;

    const scope = await getAllowedScope(req.user.id, req.user.role);
    if (!scope.all) {
      const allowed = (scope.options || []).some(o => o.type === type && o.value === value);
      if (!allowed) {
        return res.status(403).json({ message: 'You cannot target this audience' });
      }
    }

    const result = await pool.query(
      `INSERT INTO events
       (title, description, location, start_time, end_time, category, image_url,
        organizer_id, status, audience_type, audience_value)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [title, description, location, start_time, end_time, category, image_url, req.user.id,
        req.user.role === 'admin' ? 'approved' : 'pending', type, value]
    );

    if (req.user.role === 'admin') {
      const { getAudienceUserIds } = require('../config/audience');
      const { createNotification } = require('../config/notifier');
      const ids = await getAudienceUserIds(type, value);
      for (const uid of ids) {
        if (uid !== req.user.id) {
          await createNotification(uid, `New event: "${title}"`, `/events/${result.rows[0].id}`);
        }
      }
    }
    if (req.user.role === 'admin') require('../config/audience').emailAudience(result.rows[0]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// UPDATE EVENT
router.put('/:id', auth, async (req, res) => {
  if (req.user.role === 'student') {
    return res.status(403).json({ message: 'Not authorized' });
  }
  const { title, description, location, start_time, end_time, category, image_url } = req.body;
  try {
    const result = await pool.query(
      `UPDATE events SET title=$1, description=$2, location=$3, 
       start_time=$4, end_time=$5, category=$6, image_url=$7, status='pending'
       WHERE id=$8 AND organizer_id=$9 RETURNING *`,
      [title, description, location, start_time, end_time, category, image_url, req.params.id, req.user.id]
    );
    if (!result.rows[0]) return res.status(403).json({ message: 'Not authorized or event not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE EVENT
router.delete('/:id', auth, async (req, res) => {
  try {
    await pool.query('DELETE FROM rsvps WHERE event_id=$1', [req.params.id]);
    await pool.query(
      'DELETE FROM events WHERE id=$1 AND (organizer_id=$2 OR $3=\'admin\')',
      [req.params.id, req.user.id, req.user.role]
    );
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;