// ============================================
// WhatsApp Routes — /api/v1/whatsapp/*
// ============================================
// Admin endpoints for WhatsApp management.
// Webhook routes (GET/POST) are registered separately
// in index.ts as public routes (no auth).
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import { parsePagination } from "../lib/pagination.js";
import { sendTextMessage } from "../whatsapp/client.js";
import { formatPhone } from "../whatsapp/helpers.js";
import type { ApiContext } from "../types/index.js";

const whatsapp = new Hono();

// ════════════════════════════════════════════
// Authenticated admin endpoints
// ════════════════════════════════════════════


/**
 * GET /api/v1/whatsapp/logs
 * Paginated WhatsApp message logs.
 * Supports: ?user_id= &direction= &page= &per_page=
 */
whatsapp.get("/logs", scopeGuard("read:whatsapp_logs"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  let query = supabase
    .from("whatsapp_logs")
    .select(
      apiCtx.locationId
        ? "*, user:users!inner(id, full_name, email, location_id)"
        : "*, user:users(id, full_name, email)",
      { count: "exact" }
    );

  // ── Location scoping ──
  if (apiCtx.locationId) {
    query = query.eq("user.location_id", apiCtx.locationId);
  }

  // ── Optional filters ──
  const userId = c.req.query("user_id");
  if (userId) query = query.eq("user_id", userId);

  const direction = c.req.query("direction");
  if (direction) query = query.eq("direction", direction);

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
 * POST /api/v1/whatsapp/send-test
 * Admin testing tool — send a plain text message.
 * Body: { to: string, message: string }
 */
whatsapp.post("/send-test", scopeGuard("write:whatsapp"), async (c) => {
  const body = await c.req.json<{ to?: string; message?: string }>();

  if (!body.to || !body.message) {
    return c.json(
      { success: false, data: null, error: "Both 'to' and 'message' fields are required" },
      400
    );
  }

  const phone = formatPhone(body.to);
  const waMessageId = await sendTextMessage(phone, body.message);

  return c.json({
    success: true,
    data: {
      wa_message_id: waMessageId,
      sent_to: phone,
      message: body.message,
    },
    error: waMessageId ? null : "Failed to send message",
  });
});

/**
 * POST /api/v1/whatsapp/opt-in
 * Opt a user into WhatsApp notifications.
 * Body: { user_id: string, whatsapp_number: string }
 */
whatsapp.post("/opt-in", scopeGuard("write:users"), async (c) => {
  const body = await c.req.json<{ user_id?: string; whatsapp_number?: string }>();

  if (!body.user_id || !body.whatsapp_number) {
    return c.json(
      { success: false, data: null, error: "Both 'user_id' and 'whatsapp_number' are required" },
      400
    );
  }

  const supabase = getSupabase();
  const phone = formatPhone(body.whatsapp_number);

  // Update user record
  const { data: user, error } = await supabase
    .from("users")
    .update({
      whatsapp_number: phone,
      whatsapp_opted_in: true,
    })
    .eq("id", body.user_id)
    .select("id, full_name, whatsapp_number, whatsapp_opted_in")
    .single();

  if (error || !user) {
    return c.json({ success: false, data: null, error: error?.message || "User not found" }, 404);
  }

  // Send opt-in confirmation message
  await sendTextMessage(
    phone,
    `✅ WhatsApp notifications enabled!\n\nHi ${user.full_name}, you're now connected to 603 ERP.\n\nReply HELP to see available commands.`,
    user.id
  );

  return c.json({
    success: true,
    data: user,
    error: null,
  });
});

export default whatsapp;
