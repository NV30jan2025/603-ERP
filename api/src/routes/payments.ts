// ============================================
// Payments Routes — GET /api/v1/payments
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import { parsePagination } from "../lib/pagination.js";
import type { ApiContext } from "../types/index.js";

const payments = new Hono();

/**
 * GET /api/v1/payments
 * All payment transaction records. Scoped by client's location.
 */
payments.get("/", scopeGuard("read:payments"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  // Location scoping: client payments belong to clients. Join client and filter location.
  let query = supabase
    .from("client_payments")
    .select(
      apiCtx.locationId 
        ? "*, client:clients!inner(id, location_id), invoice:invoices(id, client_id, amount, status)"
        : "*, client:clients(id, location_id), invoice:invoices(id, client_id, amount, status)",
      { count: "exact" }
    );

  if (apiCtx.locationId) {
    query = query.eq("client.location_id", apiCtx.locationId);
  }

  // Pagination & order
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

  // Clean up user/metadata response to keep it clean (remove !inner join artifact from client object)
  const formattedData = (data || []).map((p: any) => {
    const { client, ...rest } = p;
    return rest;
  });

  return c.json({
    success: true,
    data: formattedData,
    meta: { total: count ?? 0, page, per_page: perPage, location_id: apiCtx.locationId },
    error: null,
  });
});

export default payments;
