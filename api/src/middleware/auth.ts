// ============================================
// API Key Authentication Middleware
// ============================================
// Flow:
//  1. Extract raw key from `x-api-key` header
//  2. Hash it with SHA-256
//  3. Look up the hash in `api_keys` table
//  4. Validate: is_active = true, not expired
//  5. Attach scopes[] and location_id to Hono context
//  6. Reject with 401 (missing/invalid) or 403 (expired/disabled)
//
// The location_id from the key is used by route handlers
// to automatically scope all Supabase queries — this prevents
// cross-hub data leakage without relying on Postgres RLS.
// ============================================

import { Context, Next } from "hono";
import { hashKey } from "../lib/hashKey.js";
import { getSupabase } from "../lib/supabase.js";
import type { ApiKeyRecord, ApiContext } from "../types/index.js";

/**
 * Hono middleware that authenticates requests via the x-api-key header.
 * On success, sets `apiCtx` in the Hono variable store.
 */
export async function authMiddleware(c: Context, next: Next) {
  const rawKey = c.req.header("x-api-key");

  // ── No key provided ──
  if (!rawKey) {
    return c.json(
      { success: false, data: null, error: "Missing x-api-key header" },
      401
    );
  }

  // ── Hash the raw key for comparison ──
  const keyHash = await hashKey(rawKey);
  const supabase = getSupabase();

  // ── Lookup in api_keys table ──
  const { data: keyRecord, error } = await supabase
    .from("api_keys")
    .select("*")
    .eq("key_hash", keyHash)
    .single<ApiKeyRecord>();

  if (error || !keyRecord) {
    return c.json(
      { success: false, data: null, error: "Invalid API key" },
      401
    );
  }

  // ── Check if key is active ──
  if (!keyRecord.is_active) {
    return c.json(
      { success: false, data: null, error: "API key has been revoked" },
      403
    );
  }

  // ── Check expiry ──
  if (keyRecord.expires_at) {
    const expiry = new Date(keyRecord.expires_at);
    if (expiry < new Date()) {
      return c.json(
        { success: false, data: null, error: "API key has expired" },
        403
      );
    }
  }

  // ── Attach context for downstream route handlers ──
  const apiCtx: ApiContext = {
    keyId: keyRecord.id,
    label: keyRecord.label,
    scopes: keyRecord.scopes,
    locationId: keyRecord.location_id,
  };

  c.set("apiCtx", apiCtx);
  await next();
}
