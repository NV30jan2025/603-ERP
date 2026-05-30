// ============================================
// Clients & Invoices & Payments Routes
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import { parsePagination } from "../lib/pagination.js";
import type { ApiContext } from "../types/index.js";

const clients = new Hono();

/**
 * GET /api/v1/clients
 * All clients, auto-scoped by API key.
 */
clients.get("/", scopeGuard("read:clients"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  let query = supabase
    .from("clients")
    .select("*", { count: "exact" });

  if (apiCtx.locationId) {
    query = query.eq("location_id", apiCtx.locationId);
  }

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
 * GET /api/v1/clients/:id/invoices
 * All invoices for a specific client.
 * Scope check: the client must belong to the key's location.
 */
clients.get("/:id/invoices", scopeGuard("read:clients"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const clientId = c.req.param("id");
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  // First verify the client belongs to this key's location
  if (apiCtx.locationId) {
    const { data: client } = await supabase
      .from("clients")
      .select("id")
      .eq("id", clientId)
      .eq("location_id", apiCtx.locationId)
      .single();

    if (!client) {
      return c.json(
        { success: false, data: null, error: "Client not found in your location" },
        404
      );
    }
  }

  let query = supabase
    .from("invoices")
    .select("*", { count: "exact" })
    .eq("client_id", clientId);

  const status = c.req.query("status");
  if (status) query = query.eq("status", status);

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

export default clients;
