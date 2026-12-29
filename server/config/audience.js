const pool = require('./db');

// Which audiences is this organizer allowed to target?
async function getAllowedScope(userId, role) {
  if (role === 'admin') return { all: true };

  const result = await pool.query(
    `SELECT body_type, body_value FROM organizer_requests
     WHERE user_id = $1 AND status = 'approved'
     ORDER BY created_at DESC LIMIT 1`,
    [userId]
  );
  const body = result.rows[0];
  if (!body) return { all: false, options: [] };

  if (body.body_type === 'src') return { all: true };
  if (body.body_type === 'faculty') {
    return { all: false, options: [{ type: 'faculty', value: body.body_value }] };
  }
  if (body.body_type === 'department') {
    return { all: false, options: [{ type: 'department', value: body.body_value }] };
  }
  if (body.body_type === 'union') {
    return { all: false, options: [{ type: 'union', value: body.body_value }] };
  }
  return { all: false, options: [] };
}

// Find the user ids that should receive an alert for an event
async function getAudienceUserIds(audienceType, audienceValue) {
  let result;
  if (audienceType === 'faculty') {
    result = await pool.query('SELECT id FROM users WHERE faculty = $1', [audienceValue]);
  } else if (audienceType === 'department') {
    result = await pool.query('SELECT id FROM users WHERE department = $1', [audienceValue]);
  } else if (audienceType === 'level') {
    result = await pool.query('SELECT id FROM users WHERE level = $1', [parseInt(audienceValue, 10)]);
  } else if (audienceType === 'union') {
    result = await pool.query(
      `SELECT m.user_id AS id FROM union_members m
       JOIN unions u ON u.id = m.union_id WHERE u.name = $1`,
      [audienceValue]
    );
  } else {
    result = await pool.query('SELECT id FROM users');
  }
  return result.rows.map(r => r.id);
}

async function emailAudience(event) {
  try {
    const { sendEventAlert } = require('./mailer');
    const ids = await getAudienceUserIds(event.audience_type, event.audience_value);
    const users = await pool.query(
      'SELECT name, email FROM users WHERE id = ANY($1) AND is_verified = TRUE AND id <> $2',
      [ids, event.organizer_id]
    );
    for (const u of users.rows) await sendEventAlert(u.email, u.name, event);
  } catch (err) {
    console.error('Audience email failed:', err.message);
  }
}

module.exports = { getAllowedScope, getAudienceUserIds, emailAudience };