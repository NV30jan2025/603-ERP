// ============================================
// Approvals Routes — GET /api/v1/approvals
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import { parsePagination } from "../lib/pagination.js";
import type { ApiContext } from "../types/index.js";

const approvals = new Hono();

/**
 * GET /api/v1/approvals
 * All approval/workflow requests. Joined to requester for location scoping.
 * Supports: ?workflow_type= &status= &requester_id=
 */
approvals.get("/", scopeGuard("read:approvals"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  let query = supabase
    .from("approval_requests")
    .select(
      apiCtx.locationId
        ? "*, requester:users!inner!approval_requests_requester_id_fkey(id, full_name, email, location_id)"
        : "*, requester:users!approval_requests_requester_id_fkey(id, full_name, email, location_id)",
      { count: "exact" }
    );

  // ── Location scoping via the requester's location ──
  if (apiCtx.locationId) {
    query = query.eq("requester.location_id", apiCtx.locationId);
  }

  // ── Optional filters ──
  const workflowType = c.req.query("workflow_type");
  if (workflowType) query = query.eq("workflow_type", workflowType);

  const status = c.req.query("status");
  if (status) query = query.eq("status", status);

  const requesterId = c.req.query("requester_id");
  if (requesterId) query = query.eq("requester_id", requesterId);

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

export default approvals;
