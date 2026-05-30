// ============================================
// Attendance Routes — GET /api/v1/attendance
// ============================================
// Returns attendance_logs filtered by the API key's
// location_id. Supports user_id, location_id, and date filters.
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import { parsePagination } from "../lib/pagination.js";
import type { ApiContext } from "../types/index.js";

const attendance = new Hono();

/**
 * GET /api/v1/attendance
 * All attendance logs. Auto-scoped by API key.
 * Supports: ?user_id= &location_id= &date= &status=
 */
attendance.get("/", scopeGuard("read:attendance"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  let query = supabase
    .from("attendance_logs")
    .select("*, user:users(id, full_name, email)", { count: "exact" });

  // ── Location scoping ──
  if (apiCtx.locationId) {
    query = query.eq("location_id", apiCtx.locationId);
  }

  // ── Optional filters ──
  const userId = c.req.query("user_id");
  if (userId) query = query.eq("user_id", userId);

  const locationId = c.req.query("location_id");
  if (locationId && !apiCtx.locationId) {
    // Only allow custom location filter if the key is global (no locked location)
    query = query.eq("location_id", locationId);
  }

  const date = c.req.query("date");
  if (date) {
    // Filter to a specific day: check_in starts on that date
    query = query.gte("check_in", `${date}T00:00:00`).lt("check_in", `${date}T23:59:59`);
  }

  const status = c.req.query("status");
  if (status) query = query.eq("status", status);

  // ── Pagination ──
  query = query.range(offset, offset + perPage - 1).order("check_in", { ascending: false });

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
 * GET /api/v1/attendance/:userId
 * Attendance logs for a specific user.
 */
attendance.get("/:userId", scopeGuard("read:attendance"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const userId = c.req.param("userId");
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  let query = supabase
    .from("attendance_logs")
    .select("*", { count: "exact" })
    .eq("user_id", userId);

  if (apiCtx.locationId) {
    query = query.eq("location_id", apiCtx.locationId);
  }

  query = query.range(offset, offset + perPage - 1).order("check_in", { ascending: false });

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

export default attendance;
