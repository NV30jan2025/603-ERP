// ============================================
// Leaves Routes — GET /api/v1/leaves
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import { parsePagination } from "../lib/pagination.js";
import type { ApiContext } from "../types/index.js";

const leaves = new Hono();

/**
 * GET /api/v1/leaves
 * All leave requests. Scoped via the user's location_id.
 * Supports: ?user_id= &status= &type=
 */
leaves.get("/", scopeGuard("read:leaves"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  // Leave requests reference user_id. We join to users to get location.
  let query = supabase
    .from("leave_requests")
    .select(
      apiCtx.locationId
        ? "*, user:users!inner!leave_requests_user_id_fkey(id, full_name, email, location_id)"
        : "*, user:users!leave_requests_user_id_fkey(id, full_name, email, location_id)",
      { count: "exact" }
    );

  // ── Location scoping: filter leaves where the user belongs to this location ──
  // Since leaves don't have a direct location_id, we use the inner join filter
  if (apiCtx.locationId) {
    query = query.eq("user.location_id", apiCtx.locationId);
  }

  // ── Optional filters ──
  const userId = c.req.query("user_id");
  if (userId) query = query.eq("user_id", userId);

  const status = c.req.query("status");
  if (status) query = query.eq("status", status);

  const type = c.req.query("type");
  if (type) query = query.eq("leave_type", type);

  // ── Pagination ──
  query = query.range(offset, offset + perPage - 1).order("created_at", { ascending: false });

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

export default leaves;
