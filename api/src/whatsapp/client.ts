// ============================================
// WhatsApp Business API Client
// Handles outbound messaging via the Meta Graph API
// ============================================

import { getSupabase } from "../lib/supabase.js";

const GRAPH_API_BASE = "https://graph.facebook.com/v19.0";

// ============================================
// Configuration
// ============================================

/**
 * Get WhatsApp API configuration from environment variables.
 * @returns Object containing phoneNumberId and accessToken
 */
function getConfig() {
  return {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || "",
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || "",
  };
}

// ============================================
// Message Logging
// ============================================

/**
 * Log a WhatsApp message to the database for audit and tracking.
 * @param params - Message details to log
 */
async function logMessage(params: {
  userId?: string;
  direction: "inbound" | "outbound";
  messageType: string;
  templateName?: string;
  content: string;
  waMessageId?: string;
  status: string;
}) {
  const supabase = getSupabase();
  await supabase.from("whatsapp_logs").insert({
    user_id: params.userId || null,
    direction: params.direction,
    message_type: params.messageType,
    template_name: params.templateName || null,
    content: params.content,
    wa_message_id: params.waMessageId || null,
    status: params.status,
  });
}

// ============================================
// Outbound Messaging Functions
// ============================================

/**
 * Send a plain text message via WhatsApp Business API.
 * @param to - Recipient phone number (E.164 format without +)
 * @param body - Message text content
 * @param userId - Optional user ID for logging association
 * @returns The WhatsApp message ID on success, or null on failure
 */
export async function sendTextMessage(
  to: string,
  body: string,
  userId?: string,
  messageType: string = "text"
): Promise<string | null> {
  try {
    const { phoneNumberId, accessToken } = getConfig();

    const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body },
      }),
    });

    const data = (await res.json()) as any;
    const waMessageId = data?.messages?.[0]?.id || null;

    await logMessage({
      userId,
      direction: "outbound",
      messageType,
      content: body,
      waMessageId,
      status: waMessageId ? "sent" : "failed",
    });

    return waMessageId;
  } catch (err) {
    console.error("[WhatsApp] sendTextMessage error:", err);
    await logMessage({
      userId,
      direction: "outbound",
      messageType,
      content: body,
      status: "failed",
    });
    return null;
  }
}

/**
 * Send a template message via WhatsApp Business API.
 * @param to - Recipient phone number (E.164 format without +)
 * @param templateName - Name of the approved WhatsApp template
 * @param languageCode - Language code for the template (e.g. "en_US")
 * @param components - Template components array (header, body, button params)
 * @param userId - Optional user ID for logging association
 * @returns The WhatsApp message ID on success, or null on failure
 */
export async function sendTemplateMessage(
  to: string,
  templateName: string,
  languageCode: string,
  components: any[],
  userId?: string
): Promise<string | null> {
  try {
    const { phoneNumberId, accessToken } = getConfig();

    const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: templateName,
          language: { code: languageCode },
          components,
        },
      }),
    });

    const data = (await res.json()) as any;
    const waMessageId = data?.messages?.[0]?.id || null;

    await logMessage({
      userId,
      direction: "outbound",
      messageType: "template",
      templateName,
      content: `Template: ${templateName}`,
      waMessageId,
      status: waMessageId ? "sent" : "failed",
    });

    return waMessageId;
  } catch (err) {
    console.error("[WhatsApp] sendTemplateMessage error:", err);
    await logMessage({
      userId,
      direction: "outbound",
      messageType: "template",
      templateName,
      content: `Template: ${templateName}`,
      status: "failed",
    });
    return null;
  }
}

/**
 * Send an interactive button message via WhatsApp Business API.
 * Supports a maximum of 3 quick-reply buttons.
 * @param to - Recipient phone number (E.164 format without +)
 * @param bodyText - Message body text
 * @param buttons - Array of button objects with id and title (max 3, titles max 20 chars)
 * @param userId - Optional user ID for logging association
 * @returns The WhatsApp message ID on success, or null on failure
 */
export async function sendInteractiveButtons(
  to: string,
  bodyText: string,
  buttons: { id: string; title: string }[],
  userId?: string
): Promise<string | null> {
  try {
    const { phoneNumberId, accessToken } = getConfig();

    const actionButtons = buttons.slice(0, 3).map((b) => ({
      type: "reply",
      reply: { id: b.id, title: b.title.slice(0, 20) },
    }));

    const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "interactive",
        interactive: {
          type: "button",
          body: { text: bodyText },
          action: { buttons: actionButtons },
        },
      }),
    });

    const data = (await res.json()) as any;
    const waMessageId = data?.messages?.[0]?.id || null;

    await logMessage({
      userId,
      direction: "outbound",
      messageType: "interactive_buttons",
      content: bodyText,
      waMessageId,
      status: waMessageId ? "sent" : "failed",
    });

    return waMessageId;
  } catch (err) {
    console.error("[WhatsApp] sendInteractiveButtons error:", err);
    await logMessage({
      userId,
      direction: "outbound",
      messageType: "interactive_buttons",
      content: bodyText,
      status: "failed",
    });
    return null;
  }
}

/**
 * Send an interactive list message via WhatsApp Business API.
 * @param to - Recipient phone number (E.164 format without +)
 * @param headerText - Header text displayed at the top of the message
 * @param bodyText - Message body text
 * @param buttonLabel - Label for the list-open button
 * @param sections - Array of sections, each containing a title and rows
 * @param userId - Optional user ID for logging association
 * @returns The WhatsApp message ID on success, or null on failure
 */
export async function sendListMessage(
  to: string,
  headerText: string,
  bodyText: string,
  buttonLabel: string,
  sections: {
    title: string;
    rows: { id: string; title: string; description?: string }[];
  }[],
  userId?: string
): Promise<string | null> {
  try {
    const { phoneNumberId, accessToken } = getConfig();

    const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "interactive",
        interactive: {
          type: "list",
          header: { type: "text", text: headerText },
          body: { text: bodyText },
          action: { button: buttonLabel, sections },
        },
      }),
    });

    const data = (await res.json()) as any;
    const waMessageId = data?.messages?.[0]?.id || null;

    await logMessage({
      userId,
      direction: "outbound",
      messageType: "interactive_list",
      content: bodyText,
      waMessageId,
      status: waMessageId ? "sent" : "failed",
    });

    return waMessageId;
  } catch (err) {
    console.error("[WhatsApp] sendListMessage error:", err);
    await logMessage({
      userId,
      direction: "outbound",
      messageType: "interactive_list",
      content: bodyText,
      status: "failed",
    });
    return null;
  }
}
