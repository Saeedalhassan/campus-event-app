const jwt = require('jsonwebtoken');
const pool = require('../config/db');

module.exports = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await pool.query('SELECT id, role FROM users WHERE id = $1', [decoded.id]);
    if (!result.rows[0]) {
      return res.status(401).json({ message: 'User no longer exists' });
    }
    req.user = { ...decoded, role: result.rows[0].role };
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};