// ============================================
// Supabase Edge Function: Missed Checkout Alert
// ============================================
// Scheduled via pg_cron at 22:00 IST (16:30 UTC).
// Notifies employees who forgot to check out.
// ============================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const GRAPH_API_BASE = "https://graph.facebook.com/v19.0";

Deno.serve(async (req) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const phoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID")!;
    const accessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN")!;

    const today = new Date().toISOString().split("T")[0];

    // Find all open attendance logs (no checkout today)
    const { data: openLogs } = await supabase
      .from("attendance_logs")
      .select("id, user_id, check_in, user:users(id, full_name, whatsapp_number, whatsapp_opted_in)")
      .gte("check_in", `${today}T00:00:00`)
      .is("check_out", null);

    if (!openLogs || openLogs.length === 0) {
      return new Response(JSON.stringify({ success: true, sent: 0 }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    let sentCount = 0;

    for (const log of openLogs) {
      try {
        const user = log.user as any;
        if (!user || !user.whatsapp_opted_in || !user.whatsapp_number) continue;

        const phone = user.whatsapp_number.replace(/[\s+\-()]/g, "");
        const checkInTime = new Date(log.check_in).toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          hour12: true,
        });

        const bodyText = `⚠️ Missed Check-out\n\nYou checked in at ${checkInTime} but haven't checked out yet.\n\nDid you forget?`;

        const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: phone,
            type: "interactive",
            interactive: {
              type: "button",
              body: { text: bodyText },
              action: {
                buttons: [
                  { type: "reply", reply: { id: "checkout_now", title: "🏁 Checkout Now" } },
                  { type: "reply", reply: { id: "already_checkout", title: "❓ I Did Checkout" } },
                ],
              },
            },
          }),
        });

        if (res.ok) {
          sentCount++;
          await supabase.from("whatsapp_logs").insert({
            user_id: user.id,
            direction: "outbound",
            message_type: "interactive_buttons",
            content: bodyText,
            status: "sent",
          });
        }
      } catch (err) {
        console.error(`[MissedCheckout] Error for log ${log.id}:`, err);
      }
    }

    return new Response(
      JSON.stringify({ success: true, sent: sentCount, total: openLogs.length }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[MissedCheckout] Fatal error:", err);
    return new Response(
      JSON.stringify({ success: false, error: String(err) }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
