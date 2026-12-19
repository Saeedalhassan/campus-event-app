const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Admin only' });
  }
  next();
};

// LIST ALL UNIONS with member count and whether I joined
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.name, u.description, u.is_automatic,
        CASE WHEN u.is_automatic THEN (SELECT COUNT(*) FROM users)
             ELSE (SELECT COUNT(*) FROM union_members m WHERE m.union_id = u.id) END AS member_count,
        CASE WHEN u.is_automatic THEN TRUE
             ELSE EXISTS (SELECT 1 FROM union_members m WHERE m.union_id = u.id AND m.user_id = $1) END AS joined
       FROM unions u
       ORDER BY u.is_automatic DESC, u.name ASC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// JOIN
router.post('/:id/join', auth, async (req, res) => {
  try {
    const union = await pool.query('SELECT is_automatic FROM unions WHERE id = $1', [req.params.id]);
    if (!union.rows[0]) return res.status(404).json({ message: 'Union not found' });
    if (union.rows[0].is_automatic) {
      return res.status(400).json({ message: 'Everyone is already a member' });
    }
    await pool.query(
      'INSERT INTO union_members (union_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Joined' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// LEAVE
router.delete('/:id/leave', auth, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM union_members WHERE union_id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Left' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ADMIN: CREATE
router.post('/', auth, adminOnly, async (req, res) => {
  const { name, description } = req.body;
  try {
    if (!name || !name.trim()) return res.status(400).json({ message: 'Name is required' });
    const result = await pool.query(
      'INSERT INTO unions (name, description) VALUES ($1, $2) RETURNING *',
      [name.trim(), description || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ message: 'A union with this name already exists' });
    res.status(500).json({ message: err.message });
  }
});

// ADMIN: EDIT
router.put('/:id', auth, adminOnly, async (req, res) => {
  const { name, description } = req.body;
  try {
    const result = await pool.query(
      'UPDATE unions SET name = $1, description = $2 WHERE id = $3 RETURNING *',
      [name.trim(), description || null, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ message: 'A union with this name already exists' });
    res.status(500).json({ message: err.message });
  }
});

// ADMIN: DELETE (SRC cannot be deleted)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const union = await pool.query('SELECT is_automatic FROM unions WHERE id = $1', [req.params.id]);
    if (union.rows[0]?.is_automatic) {
      return res.status(400).json({ message: 'SRC cannot be deleted' });
    }
    await pool.query('DELETE FROM unions WHERE id = $1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;