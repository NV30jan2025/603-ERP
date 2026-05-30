-- ============================================
-- Migration: 20260519_audit_logs_partitioning
-- Partitions audit_logs by monthly created_at ranges
-- for high-throughput log performance.
-- ============================================

-- 0. Cleanup/Recovery: if a previous run failed midway and audit_logs_legacy exists,
-- restore it first so we can do a clean, correct run.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'audit_logs_legacy'
  ) THEN
    -- If the new audit_logs is partitioned, drop it to release the name
    IF EXISTS (
      SELECT 1 FROM pg_partitioned_table 
      WHERE partrelid = 'public.audit_logs'::regclass
    ) THEN
      DROP TABLE IF EXISTS public.audit_logs CASCADE;
    END IF;
    
    -- Rename legacy table back to audit_logs
    ALTER TABLE public.audit_logs_legacy RENAME TO audit_logs;
    RAISE NOTICE 'Restored audit_logs from legacy table for clean re-run.';
  END IF;
END $$;

-- 1. Safety check: run only if audit_logs is NOT already partitioned
DO $$
DECLARE
  is_partitioned boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM pg_partitioned_table
    WHERE partrelid = 'public.audit_logs'::regclass
  ) INTO is_partitioned;

  IF is_partitioned THEN
    RAISE NOTICE 'audit_logs is already partitioned — skipping migration.';
    RETURN;
  END IF;

  -- 2. Rename existing table to _legacy
  ALTER TABLE public.audit_logs RENAME TO audit_logs_legacy;

  -- 3. Create new partitioned table with identical schema (entity_id is TEXT to match original table)
  CREATE TABLE public.audit_logs (
    id          UUID NOT NULL DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL,
    action      TEXT NOT NULL,
    entity_type TEXT,
    entity_id   TEXT, -- TEXT to match the original schema type
    old_values  JSONB,
    new_values  JSONB,
    ip_address  TEXT,
    user_agent  TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
  ) PARTITION BY RANGE (created_at);

  -- 4. Create partitions for historical + upcoming months
  --    2025-01 through 2026-12 (covers past and next ~18 months)
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_01 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_02 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_03 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-03-01') TO ('2025-04-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_04 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-04-01') TO ('2025-05-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_05 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-05-01') TO ('2025-06-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_06 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-06-01') TO ('2025-07-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_07 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-07-01') TO ('2025-08-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_08 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-08-01') TO ('2025-09-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_09 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-09-01') TO ('2025-10-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_10 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_11 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-11-01') TO ('2025-12-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2025_12 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2025-12-01') TO ('2026-01-01');

  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_01 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_02 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_03 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_04 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_05 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_06 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_07 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_08 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_09 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_10 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_11 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
  CREATE TABLE IF NOT EXISTS public.audit_logs_2026_12 PARTITION OF public.audit_logs
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

  -- Default partition catches anything that falls outside defined ranges
  CREATE TABLE IF NOT EXISTS public.audit_logs_default PARTITION OF public.audit_logs DEFAULT;

  -- 5. Copy legacy data into the new partitioned table
  INSERT INTO public.audit_logs (id, user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent, created_at)
  SELECT id, user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent, COALESCE(created_at, NOW())
  FROM public.audit_logs_legacy;

  -- 6. Re-create indexes on the partitioned table (PostgreSQL auto-propagates to child partitions)
  CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id     ON public.audit_logs (user_id);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_entity      ON public.audit_logs (entity_type, entity_id);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_action      ON public.audit_logs (action);
  CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at  ON public.audit_logs (created_at DESC);

  -- 7. Enable RLS (maintain existing policy)
  ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

  -- Re-create a permissive policy for admin roles
  CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
    FOR SELECT
    USING (
      EXISTS (
        SELECT 1 FROM public.users
        WHERE id = auth.uid()
          AND role IN ('main_admin', 'director', 'manager', 'hr')
      )
    );

  -- 8. Keep legacy table around for safety; can be dropped manually after verification
  --    DROP TABLE IF EXISTS public.audit_logs_legacy;
  RAISE NOTICE 'audit_logs successfully partitioned by month. Legacy table retained as audit_logs_legacy.';
END $$;

-- ============================================
-- Auto-create future monthly partitions via a helper function.
-- Call this in a cron job (e.g. pg_cron) or run manually each quarter.
-- ============================================
CREATE OR REPLACE FUNCTION public.create_audit_log_partition_for_month(target_month DATE)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
  partition_name TEXT;
  start_date DATE;
  end_date DATE;
BEGIN
  start_date := date_trunc('month', target_month);
  end_date   := start_date + INTERVAL '1 month';
  partition_name := 'audit_logs_' || to_char(start_date, 'YYYY_MM');

  IF NOT EXISTS (
    SELECT 1 FROM pg_class WHERE relname = partition_name AND relkind = 'r'
  ) THEN
    EXECUTE format(
      'CREATE TABLE IF NOT EXISTS public.%I PARTITION OF public.audit_logs FOR VALUES FROM (%L) TO (%L)',
      partition_name,
      start_date::text,
      end_date::text
    );
    RAISE NOTICE 'Created partition: %', partition_name;
  END IF;
END $$;

-- Pre-create 2027 Q1 partitions for forward coverage
SELECT public.create_audit_log_partition_for_month('2027-01-01'::DATE);
SELECT public.create_audit_log_partition_for_month('2027-02-01'::DATE);
SELECT public.create_audit_log_partition_for_month('2027-03-01'::DATE);
