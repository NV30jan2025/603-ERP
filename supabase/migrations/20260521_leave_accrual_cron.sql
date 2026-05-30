-- ============================================
-- Migration: Leave Accrual Scheduled Cron Job
-- ============================================
-- Schedule: 30 18 1 * * (18:30 UTC = midnight IST at the transition to the next day)
-- ============================================

-- Ensure extensions exist
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- ── Leave Accrual — Monthly at midnight IST on the 1st of every month ──
-- Note: '30 18 1 * *' corresponds to 18:30 UTC on the 1st day of month
SELECT cron.schedule('leave-accrual', '30 18 1 * *',
  $$ SELECT net.http_post(
    url := 'https://[PROJECT_REF].supabase.co/functions/v1/leave-accrual',
    headers := '{"Authorization": "Bearer [ANON_KEY]", "Content-Type": "application/json"}'::jsonb
  ) $$
);
