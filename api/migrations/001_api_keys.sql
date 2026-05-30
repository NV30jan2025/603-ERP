-- ============================================
-- Migration 001: API Keys Table
-- ============================================
-- Requires pgcrypto for the digest() SHA-256 function
CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- Stores hashed API keys for external REST API access.
-- Keys are SHA-256 hashed — the raw key is never persisted.
--
-- Each key has:
--   • scopes[]  — granular read permissions
--   • location_id — restricts all queries to a single hub
--   • expires_at — optional TTL for time-limited keys
--   • is_active — revocation flag
-- ============================================

CREATE TABLE IF NOT EXISTS public.api_keys (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- SHA-256 hash of the raw API key (e.g. erp_live_xxxxx)
  -- The raw key is shown to the admin ONCE during creation
  key_hash    TEXT NOT NULL UNIQUE,

  -- Human-readable label (e.g. "YOCC Dashboard", "603 Hub CRM")
  label       TEXT NOT NULL,

  -- Array of scope strings controlling what data this key can read
  -- Valid values: read:users, read:attendance, read:tasks,
  --              read:clients, read:leaves, read:approvals,
  --              read:analytics, read:payments
  scopes      TEXT[] NOT NULL DEFAULT '{}',

  -- If set, ALL queries made with this key are automatically
  -- filtered to only return data from this location.
  -- If NULL, the key has global (cross-hub) access.
  location_id UUID REFERENCES public.locations(id) ON DELETE SET NULL,

  -- The admin user who generated this key
  created_by  UUID NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,

  -- Optional expiry timestamp. NULL = never expires.
  expires_at  TIMESTAMPTZ,

  -- Revocation flag. Set to FALSE to disable immediately.
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,

  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Indexes ──
-- Fast lookups by key hash (used on every API request)
CREATE INDEX IF NOT EXISTS idx_api_keys_hash
  ON public.api_keys (key_hash)
  WHERE is_active = TRUE;

-- Lookup keys by creator
CREATE INDEX IF NOT EXISTS idx_api_keys_created_by
  ON public.api_keys (created_by, created_at DESC);

-- Lookup keys by location
CREATE INDEX IF NOT EXISTS idx_api_keys_location
  ON public.api_keys (location_id)
  WHERE location_id IS NOT NULL;

-- ── RLS ──
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

-- Only main_admin and director can manage API keys
CREATE POLICY "api_keys_admin_manage" ON public.api_keys
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE id = auth.uid()
        AND role IN ('main_admin', 'director')
    )
  );

-- The API service-role key bypasses RLS, so the middleware
-- can always look up keys regardless of the requesting user.

-- ── Updated-at trigger ──
DROP TRIGGER IF EXISTS trg_api_keys_updated_at ON public.api_keys;
CREATE TRIGGER trg_api_keys_updated_at
  BEFORE UPDATE ON public.api_keys
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================
-- Helper: Generate a new API key and return it
-- ============================================
-- Usage (from Supabase SQL Editor or admin panel):
--
--   SELECT * FROM public.generate_api_key(
--     'YOCC Dashboard',                           -- label
--     ARRAY['read:users', 'read:attendance'],      -- scopes
--     'uuid-of-admin-user',                        -- created_by
--     'uuid-of-location-or-null'::UUID,            -- location_id
--     NOW() + INTERVAL '90 days'                   -- expires_at
--   );
--
-- The function returns a table with the raw key (show ONCE)
-- and the database record. The raw key is a prefixed random string:
--   erp_live_ + 48 hex chars = 56-char key
-- ============================================

CREATE OR REPLACE FUNCTION public.generate_api_key(
  p_label       TEXT,
  p_scopes      TEXT[],
  p_created_by  UUID,
  p_location_id UUID DEFAULT NULL,
  p_expires_at  TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
  raw_key     TEXT,
  key_id      UUID,
  key_hash    TEXT,
  label       TEXT,
  scopes      TEXT[],
  location_id UUID,
  expires_at  TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_raw_key  TEXT;
  v_hash     TEXT;
  v_id       UUID;
BEGIN
  -- Generate a cryptographically random key with the erp_live_ prefix
  v_raw_key := 'erp_live_' || encode(gen_random_bytes(24), 'hex');

  -- SHA-256 hash for storage
  v_hash := encode(digest(v_raw_key::bytea, 'sha256'), 'hex');

  -- Insert the key record
  INSERT INTO public.api_keys (key_hash, label, scopes, location_id, created_by, expires_at)
  VALUES (v_hash, p_label, p_scopes, p_location_id, p_created_by, p_expires_at)
  RETURNING api_keys.id INTO v_id;

  -- Return the raw key (shown ONCE) plus metadata
  RETURN QUERY
  SELECT
    v_raw_key,
    v_id,
    v_hash,
    p_label,
    p_scopes,
    p_location_id,
    p_expires_at;
END;
$$;

COMMENT ON FUNCTION public.generate_api_key IS
  'Generates a new API key with SHA-256 hashing. Returns the raw key once — store it securely!';
