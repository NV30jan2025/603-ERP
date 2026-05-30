// ============================================
// WhatsApp Webhook Handler
// ============================================
// Handles Meta webhook verification and inbound messages.
// ============================================

import type { Context } from "hono";
import { getSupabase } from "../lib/supabase.js";
import { sendTextMessage } from "./client.js";
import { cleanupStaleSessions } from "./helpers.js";
import { parseAndExecute } from "./commands.js";

/**
 * Handle Meta webhook verification (GET request).
 * Meta sends hub.mode, hub.verify_token, and hub.challenge.
 * If verify_token matches our env var, respond with hub.challenge.
 */
export async function handleWebhookVerification(c: Context): Promise<Response> {
  const mode = c.req.query("hub.mode");
  const token = c.req.query("hub.verify_token");
  const challenge = c.req.query("hub.challenge");

  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;

  if (mode === "subscribe" && token === verifyToken) {
    console.log("[WhatsApp] Webhook verified successfully");
    return c.text(challenge || "", 200);
  }

  console.warn("[WhatsApp] Webhook verification failed");
  return c.json({ success: false, error: "Verification failed" }, 403);
}

/**
 * Handle inbound WhatsApp messages (POST request).
 * Parses Meta webhook payload, logs messages, and routes to command parser.
 * Always responds 200 OK immediately to Meta.
 */
export async function handleInboundMessage(c: Context): Promise<Response> {
  // Always respond 200 immediately to Meta
  const body = await c.req.json();
  
  // Process asynchronously (don't block the 200 response)
  processInboundPayload(body).catch((err) => {
    console.error("[WhatsApp] Error processing inbound:", err);
  });

  return c.json({ success: true }, 200);
}

/** Internal: process the Meta webhook payload */
async function processInboundPayload(body: any): Promise<void> {
  const supabase = getSupabase();

  // Clean up stale sessions on every webhook invocation
  await cleanupStaleSessions();

  const entry = body?.entry?.[0];
  if (!entry) return;

  const changes = entry.changes?.[0];
  if (!changes) return;

  const value = changes.value;

  // ── Handle status updates ──
  const statuses = value?.statuses;
  if (statuses && statuses.length > 0) {
    for (const status of statuses) {
      const waMessageId = status.id;
      const newStatus = status.status; // sent, delivered, read, failed
      if (waMessageId && newStatus) {
        await supabase
          .from("whatsapp_logs")
          .update({ status: newStatus })
          .eq("wa_message_id", waMessageId);
      }
    }
  }

  // ── Handle inbound messages ──
  const messages = value?.messages;
  if (!messages || messages.length === 0) return;

  for (const msg of messages) {
    const from = msg.from; // sender phone number
    const waMessageId = msg.id;
    const msgType = msg.type; // text, interactive, image, etc.

    let messageText = "";
    let buttonReplyId: string | undefined;
    let listReplyId: string | undefined;

    if (msgType === "text") {
      messageText = msg.text?.body || "";
    } else if (msgType === "interactive") {
      if (msg.interactive?.type === "button_reply") {
        buttonReplyId = msg.interactive.button_reply?.id;
        messageText = msg.interactive.button_reply?.title || "";
      } else if (msg.interactive?.type === "list_reply") {
        listReplyId = msg.interactive.list_reply?.id;
        messageText = msg.interactive.list_reply?.title || "";
      }
    }

    // Log inbound message
    await supabase.from("whatsapp_logs").insert({
      direction: "inbound",
      message_type: msgType,
      content: messageText || `[${msgType}]`,
      wa_message_id: waMessageId,
      status: "received",
    });

    // Look up user by whatsapp_number
    const { data: user } = await supabase
      .from("users")
      .select("id, full_name, email, role, whatsapp_number, whatsapp_opted_in, location_id")
      .eq("whatsapp_number", from)
      .single();

    if (!user) {
      // Try with formatted number variations
      const withPlus = "+" + from;
      const { data: userAlt } = await supabase
        .from("users")
        .select("id, full_name, email, role, whatsapp_number, whatsapp_opted_in, location_id")
        .eq("whatsapp_number", withPlus)
        .single();

      if (!userAlt) {
        await sendTextMessage(from, "❓ Your number is not registered in 603 ERP. Contact your admin.");
        return;
      }

      // Update the log with user_id
      await supabase
        .from("whatsapp_logs")
        .update({ user_id: userAlt.id })
        .eq("wa_message_id", waMessageId);

      await parseAndExecute(from, userAlt, messageText, buttonReplyId || listReplyId);
      return;
    }

    // Update the log with user_id
    await supabase
      .from("whatsapp_logs")
      .update({ user_id: user.id })
      .eq("wa_message_id", waMessageId);

    await parseAndExecute(from, user, messageText, buttonReplyId || listReplyId);
  }
}
