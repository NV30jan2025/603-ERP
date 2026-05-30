-- ============================================================
-- Location capacity & occupancy tracking
-- ============================================================

-- 1. Add occupied_seats as a real, manually editable column
ALTER TABLE public.locations
  ADD COLUMN IF NOT EXISTS occupied_seats integer NOT NULL DEFAULT 0;

-- 2. History table — records every change to capacity or occupied_seats
CREATE TABLE IF NOT EXISTS public.location_capacity_history (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id     uuid NOT NULL REFERENCES public.locations(id) ON DELETE CASCADE,
  changed_by      uuid REFERENCES public.users(id) ON DELETE SET NULL,
  old_capacity    integer,
  new_capacity    integer,
  old_occupied_seats integer,
  new_occupied_seats integer,
  notes           text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_loc_capacity_history_location
  ON public.location_capacity_history(location_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_loc_capacity_history_user
  ON public.location_capacity_history(changed_by, created_at DESC);

-- 3. Enable RLS (admins/managers can read; inserts done via service role)
ALTER TABLE public.location_capacity_history ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'location_capacity_history'
      AND policyname = 'loc_capacity_history_select'
  ) THEN
    EXECUTE '
      CREATE POLICY loc_capacity_history_select
        ON public.location_capacity_history
        FOR SELECT
        USING (
          EXISTS (
            SELECT 1 FROM public.users u
            WHERE u.id = auth.uid()
              AND u.role IN (''main_admin'', ''director'', ''manager'', ''hr'')
          )
        )
    ';
  END IF;
END
$$;
