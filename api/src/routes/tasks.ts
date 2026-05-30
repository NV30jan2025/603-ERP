// ============================================
// Tasks Routes — GET /api/v1/tasks
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import { parsePagination } from "../lib/pagination.js";
import type { ApiContext } from "../types/index.js";

const tasks = new Hono();

/**
 * GET /api/v1/tasks
 * All tasks, auto-scoped by API key.
 * Supports: ?assigned_to= &status= &priority=
 */
tasks.get("/", scopeGuard("read:tasks"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  let query = supabase
    .from("tasks")
    .select("*, assignee:users!assigned_to(id, full_name, email)", { count: "exact" });

  // ── Location scoping ──
  if (apiCtx.locationId) {
    query = query.eq("location_id", apiCtx.locationId);
  }

  // ── Optional filters ──
  const assignedTo = c.req.query("assigned_to");
  if (assignedTo) query = query.eq("assigned_to", assignedTo);

  const status = c.req.query("status");
  if (status) query = query.eq("status", status);

  const priority = c.req.query("priority");
  if (priority) query = query.eq("priority", priority);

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

/**
 * GET /api/v1/tasks/:id
 * Single task detail.
 */
tasks.get("/:id", scopeGuard("read:tasks"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const taskId = c.req.param("id");
  const supabase = getSupabase();

  let query = supabase
    .from("tasks")
    .select("*, assignee:users!assigned_to(id, full_name, email)")
    .eq("id", taskId);

  if (apiCtx.locationId) {
    query = query.eq("location_id", apiCtx.locationId);
  }

  const { data, error } = await query.single();

  if (error || !data) {
    return c.json({ success: false, data: null, error: "Task not found" }, 404);
  }

  return c.json({ success: true, data, error: null });
});

export default tasks;
