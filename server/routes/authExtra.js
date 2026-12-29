const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const auth = require('../middleware/auth');
let bcrypt;
try { bcrypt = require('bcryptjs'); } catch (e) { bcrypt = require('bcrypt'); }
const { sendVerificationEmail } = require('../config/mailer');
const crypto = require('crypto');

const USER_FIELDS = `id, name, email, role, avatar_url, bio, faculty, department, level,
  index_number, phone, verification_status, verification_reason,
  organizer_status, profile_complete`;

// LIST OF UNIONS (for organizer registration)
router.get('/unions-list', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name FROM unions WHERE is_automatic = FALSE ORDER BY name'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// REGISTER
router.post('/register', async (req, res) => {
  const {
    name, password, role, faculty, department, level,
    index_number, phone, body_type, body_value, note
  } = req.body;
  const email = (req.body.email || '').trim().toLowerCase();

  try {
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (!faculty || !department || !level || !index_number) {
      return res.status(400).json({ message: 'Faculty, department, level and index number are required' });
    }
    const lvl = parseInt(level, 10);
    if (![100, 200, 300, 400].includes(lvl)) {
      return res.status(400).json({ message: 'Level must be 100, 200, 300 or 400' });
    }
    const wantsOrganizer = role === 'organizer';
    if (wantsOrganizer && (!body_type || !body_value)) {
      return res.status(400).json({ message: 'Please choose the body you represent' });
    }

    const emailExists = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (emailExists.rows[0]) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    const indexExists = await pool.query(
      'SELECT id FROM users WHERE LOWER(index_number) = LOWER($1)', [index_number.trim()]
    );
    if (indexExists.rows[0]) {
      return res.status(400).json({ message: 'This index number is already registered' });
    }

    const hash = await bcrypt.hash(password, 10);
    const inserted = await pool.query(
      `INSERT INTO users
        (name, email, password_hash, role, is_verified, faculty, department, level,
         index_number, phone, verification_status, organizer_status, profile_complete)
       VALUES ($1,$2,$3,'student',FALSE,$4,$5,$6,$7,$8,'pending',$9,TRUE)
       RETURNING ${USER_FIELDS}`,
      [name.trim(), email, hash, faculty, department, lvl, index_number.trim(),
        phone || null, wantsOrganizer ? 'pending' : 'none']
    );
    const user = inserted.rows[0];

    if (wantsOrganizer) {
      await pool.query(
        `INSERT INTO organizer_requests (user_id, body_type, body_value, note)
         VALUES ($1,$2,$3,$4)`,
        [user.id, body_type, body_value, note || '']
      );
    }

   const verifyToken = crypto.randomBytes(32).toString('hex');
   await pool.query('UPDATE users SET verification_token=$1 WHERE id=$2', [verifyToken, user.id]);
   await sendVerificationEmail(email, name, verifyToken);
   res.status(201).json({ message: 'Check your email and click the link before logging in.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CURRENT USER (fresh from database)
router.get('/me', auth, async (req, res) => {
  try {
    const result = await pool.query(`SELECT ${USER_FIELDS} FROM users WHERE id = $1`, [req.user.id]);
    if (!result.rows[0]) return res.status(404).json({ message: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// COMPLETE PROFILE (existing users)
router.put('/complete-profile', auth, async (req, res) => {
  const { faculty, department, level, index_number, phone } = req.body;
  try {
    const lvl = parseInt(level, 10);
    if (!faculty || !department || ![100, 200, 300, 400].includes(lvl) || !index_number) {
      return res.status(400).json({ message: 'Faculty, department, level and index number are required' });
    }
    const taken = await pool.query(
      'SELECT id FROM users WHERE LOWER(index_number) = LOWER($1) AND id <> $2',
      [index_number.trim(), req.user.id]
    );
    if (taken.rows[0]) {
      return res.status(400).json({ message: 'This index number is already registered' });
    }
    const result = await pool.query(
      `UPDATE users SET faculty=$1, department=$2, level=$3, index_number=$4, phone=$5,
       profile_complete=TRUE,
       verification_status = CASE WHEN verification_status='rejected' THEN 'pending' ELSE verification_status END,
       verification_reason = CASE WHEN verification_status='rejected' THEN NULL ELSE verification_reason END
       WHERE id=$6 RETURNING ${USER_FIELDS}`,
      [faculty, department, lvl, index_number.trim(), phone || null, req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/resend-verification', async (req, res) => {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const token = crypto.randomBytes(32).toString('hex');
    const result = await pool.query(
      'UPDATE users SET verification_token=$1 WHERE email=$2 AND is_verified=FALSE RETURNING name',
      [token, email]
    );
    if (result.rows[0]) await sendVerificationEmail(email, result.rows[0].name, token);
    res.json({ message: 'If that account needs verification, a new link has been sent.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;