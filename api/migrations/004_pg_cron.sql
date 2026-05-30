-- ============================================
-- Migration 004: pg_cron Scheduled Jobs
-- ============================================
-- Requires pg_cron and pg_net extensions enabled.
-- Replace [PROJECT_REF] and [ANON_KEY] with actual values.
-- ============================================

-- Enable required extensions (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- ── Daily Digest — 09:00 IST (03:30 UTC) every day ──
SELECT cron.schedule('daily-digest', '30 3 * * *',
  $$ SELECT net.http_post(
    url := 'https://[PROJECT_REF].supabase.co/functions/v1/daily-digest',
    headers := '{"Authorization": "Bearer [ANON_KEY]", "Content-Type": "application/json"}'::jsonb
  ) $$
);

-- ── Missed Checkout Alert — 22:00 IST (16:30 UTC) every day ──
SELECT cron.schedule('missed-checkout', '30 16 * * *',
  $$ SELECT net.http_post(
    url := 'https://[PROJECT_REF].supabase.co/functions/v1/missed-checkout',
    headers := '{"Authorization": "Bearer [ANON_KEY]", "Content-Type": "application/json"}'::jsonb
  ) $$
);

-- ── Weekly Manager Report — 09:00 IST (03:30 UTC) every Monday ──
SELECT cron.schedule('weekly-report', '30 3 * * 1',
  $$ SELECT net.http_post(
    url := 'https://[PROJECT_REF].supabase.co/functions/v1/weekly-report',
    headers := '{"Authorization": "Bearer [ANON_KEY]", "Content-Type": "application/json"}'::jsonb
  ) $$
);

-- ── Occupancy Snapshot — Every hour on the hour ──
SELECT cron.schedule('occupancy-snapshot', '0 * * * *',
  $$ SELECT net.http_post(
    url := 'https://[PROJECT_REF].supabase.co/functions/v1/occupancy-snapshot',
    headers := '{"Authorization": "Bearer [ANON_KEY]", "Content-Type": "application/json"}'::jsonb
  ) $$
);
