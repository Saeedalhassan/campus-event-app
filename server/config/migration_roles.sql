-- USER FIELDS
ALTER TABLE users ADD COLUMN IF NOT EXISTS faculty TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS department TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS level INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS index_number TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) DEFAULT 'pending';
ALTER TABLE users ADD COLUMN IF NOT EXISTS verification_reason TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS organizer_status VARCHAR(20) DEFAULT 'none';
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_complete BOOLEAN DEFAULT FALSE;

-- EXISTING USERS: auto-verified, existing organizers and admins approved
UPDATE users SET verification_status = 'verified';
UPDATE users SET organizer_status = 'approved' WHERE role IN ('organizer', 'admin');

-- UNIONS
CREATE TABLE IF NOT EXISTS unions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  is_automatic BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS union_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  union_id UUID REFERENCES unions(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(union_id, user_id)
);

-- ORGANIZER REQUESTS
CREATE TABLE IF NOT EXISTS organizer_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  body_type VARCHAR(20) NOT NULL,
  body_value TEXT NOT NULL,
  note TEXT,
  status VARCHAR(20) DEFAULT 'pending',
  reason TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- EVENT AUDIENCE
ALTER TABLE events ADD COLUMN IF NOT EXISTS audience_type VARCHAR(20) DEFAULT 'campus';
ALTER TABLE events ADD COLUMN IF NOT EXISTS audience_value TEXT;

-- STARTER UNIONS
INSERT INTO unions (name, description, is_automatic) VALUES
  ('SRC', 'Students'' Representative Council - every student is a member', TRUE),
  ('DASA', NULL, FALSE),
  ('MAMSU', NULL, FALSE),
  ('GMSA', NULL, FALSE),
  ('GUSA', NULL, FALSE),
  ('Scripture Union (SU)', 'Christian fellowship', FALSE),
  ('PENSA', 'Pentecost Students and Associates', FALSE),
  ('Catholic Students'' Union', 'Catholic fellowship', FALSE)
ON CONFLICT (name) DO NOTHING;