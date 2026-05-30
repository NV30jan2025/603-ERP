-- ========================================================
-- Phase 3: AI Intelligence, Automation, & Backup Schema
-- ========================================================

-- 1. AI Assistant Chatbot Tables
CREATE TABLE IF NOT EXISTS public.ai_conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ai_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES public.ai_conversations(id) ON DELETE CASCADE NOT NULL,
    role TEXT NOT NULL, -- 'user', 'assistant', 'system'
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ai_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID REFERENCES public.ai_conversations(id) ON DELETE CASCADE NOT NULL,
    action_type TEXT NOT NULL, -- 'create_task', 'bulk_assign', 'update_status', etc.
    payload JSONB NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'executed'
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ai_action_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action_id UUID REFERENCES public.ai_actions(id) ON DELETE SET NULL,
    action_type TEXT NOT NULL,
    status TEXT NOT NULL, -- 'success', 'failed'
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- 2. Google Sheets Backup & Automation Tables
CREATE TABLE IF NOT EXISTS public.backup_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    frequency TEXT NOT NULL, -- 'daily', 'weekly', 'manual'
    last_run TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'idle', -- 'idle', 'running', 'success', 'failed'
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.sync_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID REFERENCES public.backup_jobs(id) ON DELETE CASCADE NOT NULL,
    data_type TEXT NOT NULL, -- 'attendance', 'reports', 'tasks', 'employees'
    records_count INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL, -- 'success', 'failed'
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.export_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    export_type TEXT NOT NULL, -- 'attendance', 'reports', 'tasks', 'employees', 'all'
    format TEXT NOT NULL DEFAULT 'Google Sheets',
    status TEXT NOT NULL, -- 'success', 'failed'
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable Row Level Security (RLS) on all new tables
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_action_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.backup_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.export_history ENABLE ROW LEVEL SECURITY;

-- 3. Row Level Security Policies

-- AI Conversations: Users can access only their own sessions
CREATE POLICY ai_conv_select ON public.ai_conversations FOR SELECT USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'main_admin'));
CREATE POLICY ai_conv_insert ON public.ai_conversations FOR INSERT WITH CHECK (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'main_admin'));
CREATE POLICY ai_conv_update ON public.ai_conversations FOR UPDATE USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'main_admin'));
CREATE POLICY ai_conv_delete ON public.ai_conversations FOR DELETE USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'main_admin'));

-- AI Messages: Users can access messages in their own sessions
CREATE POLICY ai_msg_select ON public.ai_messages FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.ai_conversations WHERE id = conversation_id AND user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'main_admin')
);
CREATE POLICY ai_msg_insert ON public.ai_messages FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.ai_conversations WHERE id = conversation_id AND user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'main_admin')
);

-- AI Actions: Access linked to owned conversation
CREATE POLICY ai_act_select ON public.ai_actions FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.ai_conversations WHERE id = conversation_id AND user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'main_admin')
);
CREATE POLICY ai_act_insert ON public.ai_actions FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.ai_conversations WHERE id = conversation_id AND user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'main_admin')
);
CREATE POLICY ai_act_update ON public.ai_actions FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.ai_conversations WHERE id = conversation_id AND user_id = auth.uid()) OR
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'main_admin')
);

-- AI Action Logs: Admins and Management roles only
CREATE POLICY ai_log_select ON public.ai_action_logs FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('main_admin', 'director', 'hr', 'manager'))
);
CREATE POLICY ai_log_insert ON public.ai_action_logs FOR INSERT WITH CHECK (true);

-- Backup, Sync, & Export policies: restricted to administrative & operational manager roles
CREATE POLICY backup_jobs_all ON public.backup_jobs FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('main_admin', 'director', 'hr', 'manager'))
);
CREATE POLICY sync_logs_all ON public.sync_logs FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('main_admin', 'director', 'hr', 'manager'))
);
CREATE POLICY export_hist_all ON public.export_history FOR ALL USING (
    EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role IN ('main_admin', 'director', 'hr', 'manager'))
);

-- Insert baseline backup jobs
INSERT INTO public.backup_jobs (name, frequency, status) VALUES
('Daily Operational Sync', 'daily', 'idle'),
('Weekly Financial Sync', 'weekly', 'idle')
ON CONFLICT DO NOTHING;
