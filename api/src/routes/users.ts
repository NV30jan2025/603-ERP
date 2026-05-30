// ============================================
// Users Routes — GET /api/v1/users
// ============================================
// Returns users filtered by the API key's location_id.
// If location_id is null on the key, returns all users.
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import { parsePagination } from "../lib/pagination.js";
import type { ApiContext } from "../types/index.js";

const users = new Hono();

/**
 * GET /api/v1/users
 * List all users, auto-scoped by API key's location_id.
 * Supports: ?role= &is_active=
 */
users.get("/", scopeGuard("read:users"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  let query = supabase
    .from("users")
    .select("id, email, full_name, role, location_id, is_active", { count: "exact" });

  // ── Location scoping: API key restricts to its hub ──
  if (apiCtx.locationId) {
    query = query.eq("location_id", apiCtx.locationId);
  }

  // ── Optional filters ──
  const role = c.req.query("role");
  if (role) query = query.eq("role", role);

  const isActive = c.req.query("is_active");
  if (isActive !== undefined && isActive !== "") {
    query = query.eq("is_active", isActive === "true");
  }

  // ── Pagination ──
  query = query.range(offset, offset + perPage - 1).order("full_name");

  const { data, count, error } = await query;

  if (error) {
    if (error.code === "PGRST103" || error.message.includes("range not satisfiable")) {
      return c.json({
        success: true,
        data: [],
        meta: { total: 0, page, per_page: perPage, location_id: apiCtx.locationId },
        error: null,
      });
    }
    return c.json({ success: false, data: null, error: error.message }, 500);
  }

  return c.json({
    success: true,
    data,
    meta: { total: count ?? 0, page, per_page: perPage, location_id: apiCtx.locationId },
    error: null,
  });
});

/**
 * GET /api/v1/users/:id
 * Single user detail. Still respects location scoping.
 */
users.get("/:id", scopeGuard("read:users"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const userId = c.req.param("id");
  const supabase = getSupabase();

  let query = supabase
    .from("users")
    .select("*")
    .eq("id", userId);

  // Ensure the user belongs to the key's hub
  if (apiCtx.locationId) {
    query = query.eq("location_id", apiCtx.locationId);
  }

  const { data, error } = await query.single();

  if (error || !data) {
    return c.json({ success: false, data: null, error: "User not found" }, 404);
  }

  return c.json({ success: true, data, error: null });
});

export default users;
