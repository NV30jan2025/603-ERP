// ============================================
// Supabase Client — Service-Role Access
// ============================================
// Uses the SERVICE_ROLE key so the API can bypass RLS.
// This is intentional: the API enforces its own scoping
// via api_keys.location_id and api_keys.scopes[].
//
// Every query that touches location-specific data MUST
// include a .eq("location_id", ctx.locationId) filter
// when locationId is non-null. This is handled at the
// route level, not via Postgres RLS, because the API
// operates as a system-level service (no end-user JWT).
// ============================================

import { createClient, SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

/**
 * Returns a singleton Supabase client using the service-role key.
 * Reads from environment variables (works in both Node.js and CF Workers).
 */
export function getSupabase(env?: Record<string, string>): SupabaseClient {
  if (_client) return _client;

  const url =
    env?.SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key =
    env?.SUPABASE_SERVICE_KEY ?? process.env.SUPABASE_SERVICE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_KEY environment variables"
    );
  }

  _client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return _client;
}
