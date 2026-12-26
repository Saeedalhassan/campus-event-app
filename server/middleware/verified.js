const jwt = require('jsonwebtoken');
const pool = require('../config/db');

module.exports = async (req, res, next) => {
  // Viewing and deleting stay open
  if (req.method !== 'POST' && req.method !== 'PUT') return next();

  let decoded;
  try {
    decoded = jwt.verify(req.headers.authorization.split(' ')[1], process.env.JWT_SECRET);
  } catch {
    return next(); // the route's own login check will reject this
  }

  try {
    const result = await pool.query(
      'SELECT role, verification_status FROM users WHERE id = $1',
      [decoded.id]
    );
    const user = result.rows[0];
    if (user && user.role !== 'admin' && user.verification_status !== 'verified') {
      return res.status(403).json({
        code: 'NOT_VERIFIED',
        message: 'Your account must be verified before you can do this.'
      });
    }
    next();
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};