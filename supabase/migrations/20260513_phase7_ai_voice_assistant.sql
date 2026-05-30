-- ============================================
-- Phase 7: AI Voice Assistant & Conversational ERP
-- Migration: 20260513_phase7_ai_voice_assistant
-- ============================================

-- 1. AI Voice Sessions — tracks each voice assistant session
CREATE TABLE IF NOT EXISTS ai_voice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  session_type TEXT NOT NULL DEFAULT 'general' CHECK (session_type IN ('general','task_update','attendance','report','workflow','analytics')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','cancelled','error')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  total_commands INT DEFAULT 0,
  total_actions_executed INT DEFAULT 0,
  context_snapshot JSONB DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_voice_sessions_user ON ai_voice_sessions(user_id);
CREATE INDEX idx_ai_voice_sessions_status ON ai_voice_sessions(status);

-- 2. AI Voice Commands — individual voice utterances + parsed intents
CREATE TABLE IF NOT EXISTS ai_voice_commands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES ai_voice_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  raw_transcript TEXT NOT NULL,
  cleaned_transcript TEXT,
  detected_language TEXT DEFAULT 'en',
  intent TEXT NOT NULL DEFAULT 'unknown' CHECK (intent IN (
    'unknown','task_update','task_create','task_assign','attendance_checkin',
    'attendance_checkout','attendance_correction','report_generate','report_query',
    'leave_request','escalation_create','analytics_query','workflow_execute',
    'employee_query','location_query','general_question','greeting','confirmation','rejection'
  )),
  intent_confidence DECIMAL(3,2) DEFAULT 0.00,
  extracted_entities JSONB DEFAULT '{}',
  ai_response TEXT,
  action_required BOOLEAN DEFAULT FALSE,
  action_executed BOOLEAN DEFAULT FALSE,
  processing_time_ms INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_voice_commands_session ON ai_voice_commands(session_id);
CREATE INDEX idx_ai_voice_commands_intent ON ai_voice_commands(intent);

-- 3. AI Voice Action Logs — audit trail for all actions executed via voice
CREATE TABLE IF NOT EXISTS ai_voice_action_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  command_id UUID REFERENCES ai_voice_commands(id),
  session_id UUID REFERENCES ai_voice_sessions(id),
  user_id UUID NOT NULL REFERENCES users(id),
  action_type TEXT NOT NULL CHECK (action_type IN (
    'task_created','task_updated','task_assigned','task_completed',
    'attendance_marked','attendance_corrected',
    'report_generated','report_submitted',
    'leave_requested','escalation_created',
    'workflow_triggered','query_executed'
  )),
  entity_type TEXT,
  entity_id UUID,
  action_payload JSONB DEFAULT '{}',
  result_status TEXT NOT NULL DEFAULT 'pending' CHECK (result_status IN ('pending','confirmed','executed','failed','cancelled')),
  result_message TEXT,
  requires_confirmation BOOLEAN DEFAULT TRUE,
  confirmed_at TIMESTAMPTZ,
  executed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_voice_action_logs_user ON ai_voice_action_logs(user_id);
CREATE INDEX idx_ai_voice_action_logs_status ON ai_voice_action_logs(result_status);

-- 4. AI Generated Reports — AI-drafted reports from voice conversations
CREATE TABLE IF NOT EXISTS ai_generated_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES ai_voice_sessions(id),
  user_id UUID NOT NULL REFERENCES users(id),
  report_type TEXT NOT NULL DEFAULT 'eod' CHECK (report_type IN ('morning','midday','eod','weekly','custom','attendance_summary','task_summary')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  structured_data JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','approved','rejected')),
  source_transcripts TEXT[],
  location_id UUID REFERENCES locations(id),
  submitted_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_generated_reports_user ON ai_generated_reports(user_id);
CREATE INDEX idx_ai_generated_reports_type ON ai_generated_reports(report_type);

-- 5. AI Attendance Actions — special audit table for voice-assisted attendance
CREATE TABLE IF NOT EXISTS ai_attendance_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES ai_voice_sessions(id),
  user_id UUID NOT NULL REFERENCES users(id),
  action_type TEXT NOT NULL CHECK (action_type IN ('checkin','checkout','correction','reminder_sent')),
  attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in_time TIME,
  check_out_time TIME,
  original_attendance_id UUID,
  correction_reason TEXT,
  ai_detected BOOLEAN DEFAULT TRUE,
  user_confirmed BOOLEAN DEFAULT FALSE,
  confirmed_at TIMESTAMPTZ,
  hr_notified BOOLEAN DEFAULT FALSE,
  manager_notified BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_attendance_actions_user ON ai_attendance_actions(user_id);
CREATE INDEX idx_ai_attendance_actions_date ON ai_attendance_actions(attendance_date);

-- 6. AI Context Memory — short-term operational memory for conversation continuity
CREATE TABLE IF NOT EXISTS ai_context_memory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  session_id UUID REFERENCES ai_voice_sessions(id),
  context_key TEXT NOT NULL,
  context_value JSONB NOT NULL,
  context_type TEXT DEFAULT 'session' CHECK (context_type IN ('session','persistent','workflow')),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_context_memory_user ON ai_context_memory(user_id);
CREATE INDEX idx_ai_context_memory_session ON ai_context_memory(session_id);
CREATE INDEX idx_ai_context_memory_key ON ai_context_memory(context_key);

-- 7. Enable RLS on all Phase 7 tables
ALTER TABLE ai_voice_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_voice_commands ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_voice_action_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_generated_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_attendance_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_context_memory ENABLE ROW LEVEL SECURITY;

-- RLS Policies: users see own data, admins see all
CREATE POLICY "ai_voice_sessions_own" ON ai_voice_sessions FOR ALL USING (
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('main_admin','director','manager','hr'))
);

CREATE POLICY "ai_voice_commands_own" ON ai_voice_commands FOR ALL USING (
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('main_admin','director','manager','hr'))
);

CREATE POLICY "ai_voice_action_logs_own" ON ai_voice_action_logs FOR ALL USING (
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('main_admin','director','manager','hr'))
);

CREATE POLICY "ai_generated_reports_own" ON ai_generated_reports FOR ALL USING (
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('main_admin','director','manager','hr'))
);

CREATE POLICY "ai_attendance_actions_own" ON ai_attendance_actions FOR ALL USING (
  auth.uid() = user_id OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('main_admin','director','manager','hr'))
);

CREATE POLICY "ai_context_memory_own" ON ai_context_memory FOR ALL USING (
  auth.uid() = user_id
);
