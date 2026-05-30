-- ============================================
-- Migration 003: WhatsApp Integration & Occupancy
-- ============================================
-- Adds WhatsApp messaging support, session management,
-- location capacity tracking, and occupancy logging.
-- ============================================

-- ── Add WhatsApp columns to users table ──
ALTER TABLE users ADD COLUMN IF NOT EXISTS whatsapp_number TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS whatsapp_opted_in BOOLEAN DEFAULT false;

-- ── WhatsApp message logs ──
CREATE TABLE IF NOT EXISTS whatsapp_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  direction TEXT CHECK (direction IN ('inbound', 'outbound')),
  message_type TEXT,
  template_name TEXT,
  content TEXT,
  wa_message_id TEXT,
  status TEXT DEFAULT 'sent',
  created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_logs_user_id ON whatsapp_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_logs_wa_message_id ON whatsapp_logs(wa_message_id);
CREATE INDEX IF NOT EXISTS idx_whatsapp_logs_direction ON whatsapp_logs(direction);

-- ── WhatsApp conversation session state ──
CREATE TABLE IF NOT EXISTS whatsapp_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  whatsapp_number TEXT UNIQUE,
  user_id UUID REFERENCES users(id),
  current_flow TEXT,
  flow_step INT DEFAULT 0,
  flow_data JSONB DEFAULT '{}',
  last_active TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_whatsapp_sessions_number ON whatsapp_sessions(whatsapp_number);

-- ── Location occupancy snapshots ──
CREATE TABLE IF NOT EXISTS occupancy_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID REFERENCES locations(id),
  timestamp TIMESTAMP DEFAULT now(),
  total_capacity INT,
  checked_in_count INT,
  occupancy_percent NUMERIC(5,2),
  peak_hour BOOLEAN DEFAULT false
);

CREATE INDEX IF NOT EXISTS idx_occupancy_logs_location_id ON occupancy_logs(location_id);
CREATE INDEX IF NOT EXISTS idx_occupancy_logs_timestamp ON occupancy_logs(timestamp);

-- ── Add capacity & address columns to locations ──
ALTER TABLE locations ADD COLUMN IF NOT EXISTS total_capacity INT DEFAULT 50;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE locations ADD COLUMN IF NOT EXISTS lat NUMERIC(10,7);
ALTER TABLE locations ADD COLUMN IF NOT EXISTS lng NUMERIC(10,7);

-- ── Daily work reports table ──
CREATE TABLE IF NOT EXISTS daily_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  work_done TEXT,
  blockers TEXT,
  productivity_rating INT CHECK (productivity_rating BETWEEN 1 AND 5),
  report_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_daily_reports_user_id ON daily_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_daily_reports_date ON daily_reports(report_date);
