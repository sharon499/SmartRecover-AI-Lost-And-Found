-- SmartRecover Free Cloud Database Schema (Supabase / PostgreSQL)
-- Run this SQL in your free Supabase project's SQL Editor if you want
-- multi-device / cross-browser syncing across all campus users.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  usn TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  department TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student',
  date_joined TEXT
);

CREATE TABLE IF NOT EXISTS lost_items (
  id TEXT PRIMARY KEY,
  item_name TEXT NOT NULL,
  category TEXT,
  description TEXT,
  date TEXT,
  time_received TEXT,
  location TEXT,
  reported_by TEXT,
  reported_by_usn TEXT REFERENCES users(usn),
  contact_phone TEXT,
  contact_email TEXT,
  department TEXT,
  status TEXT,
  admin_approved BOOLEAN DEFAULT FALSE,
  solved BOOLEAN DEFAULT FALSE,
  resolution_date TEXT,
  solution_note TEXT,
  image_url TEXT,
  image_signature JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS found_items (
  id TEXT PRIMARY KEY,
  item_name TEXT NOT NULL,
  category TEXT,
  description TEXT,
  date TEXT,
  time_received TEXT,
  location TEXT,
  found_by TEXT,
  found_by_usn TEXT REFERENCES users(usn),
  contact_phone TEXT,
  contact_email TEXT,
  department TEXT,
  status TEXT,
  admin_approved BOOLEAN DEFAULT FALSE,
  solved BOOLEAN DEFAULT FALSE,
  reward_claimed BOOLEAN DEFAULT FALSE,
  resolution_date TEXT,
  solution_note TEXT,
  image_url TEXT,
  image_signature JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_matches (
  match_id TEXT PRIMARY KEY,
  lost_report_id TEXT REFERENCES lost_items(id) ON DELETE CASCADE,
  found_report_id TEXT REFERENCES found_items(id) ON DELETE CASCADE,
  confidence_score INTEGER,
  image_score INTEGER,
  description_score INTEGER,
  location_score INTEGER,
  weights_used JSONB,
  image_metrics JSONB,
  satisfied_criteria JSONB,
  breakdown JSONB,
  status TEXT NOT NULL,
  solved BOOLEAN DEFAULT FALSE,
  evaluation_timestamp TIMESTAMPTZ,
  verified_by TEXT,
  verification_date TEXT,
  approved_by TEXT,
  approval_date TEXT,
  resolution_date TEXT,
  rejection_reason TEXT,
  reward_issued JSONB,
  action_history JSONB DEFAULT '[]'::JSONB
);

CREATE TABLE IF NOT EXISTS claims (
  claim_id TEXT PRIMARY KEY,
  student_name TEXT,
  usn TEXT,
  email TEXT,
  phone TEXT,
  item_details TEXT,
  proof_description TEXT,
  id_card_file_name TEXT,
  date_submitted TEXT,
  time_received TEXT,
  status TEXT,
  solution_note TEXT
);

CREATE TABLE IF NOT EXISTS rewards (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT,
  discount TEXT,
  description TEXT,
  item_reported TEXT,
  awarded_to_usn TEXT,
  match_id TEXT,
  date TEXT,
  validity TEXT
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  usn TEXT,
  title TEXT,
  headline TEXT,
  message TEXT,
  coupon JSONB,
  date TEXT,
  displayed BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS rejected_pairs (
  pair_key TEXT PRIMARY KEY,
  reason TEXT,
  rejected_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  display_time TEXT,
  action TEXT NOT NULL,
  actor TEXT,
  actor_role TEXT,
  target_id TEXT,
  details TEXT
);

CREATE INDEX IF NOT EXISTS idx_lost_usn ON lost_items(reported_by_usn);
CREATE INDEX IF NOT EXISTS idx_found_usn ON found_items(found_by_usn);
CREATE INDEX IF NOT EXISTS idx_matches_status ON ai_matches(status);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_log(timestamp DESC);
