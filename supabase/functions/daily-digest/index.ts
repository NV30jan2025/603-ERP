// ============================================
// Supabase Edge Function: Daily Digest
// ============================================
// Scheduled via pg_cron at 09:00 IST (03:30 UTC).
// Sends a morning digest to all active employees.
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

    // Fetch all active employees who opted in to WhatsApp
    const { data: employees } = await supabase
      .from("users")
      .select("id, full_name, whatsapp_number, whatsapp_opted_in")
      .eq("is_active", true)
      .eq("whatsapp_opted_in", true)
      .not("whatsapp_number", "is", null);

    if (!employees || employees.length === 0) {
      return new Response(JSON.stringify({ success: true, sent: 0 }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    let sentCount = 0;
    const today = new Date().toISOString().split("T")[0];

    for (const emp of employees) {
      try {
        // Get pending tasks count
        const { count: pendingTasks } = await supabase
          .from("tasks")
          .select("id", { count: "exact", head: true })
          .eq("assigned_to", emp.id)
          .in("status", ["pending", "in_progress"]);

        // Get top 3 high priority tasks
        const { data: highTasks } = await supabase
          .from("tasks")
          .select("title")
          .eq("assigned_to", emp.id)
          .eq("priority", "high")
          .in("status", ["pending", "in_progress"])
          .limit(3);

        // Check today's attendance
        const { data: attendance } = await supabase
          .from("attendance_logs")
          .select("id")
          .eq("user_id", emp.id)
          .gte("check_in", `${today}T00:00:00`)
          .limit(1);

        const taskList = highTasks && highTasks.length > 0
          ? highTasks.map((t) => `• ${t.title}`).join("\n")
          : "• None";

        const attendanceStatus = attendance && attendance.length > 0
          ? "Checked In ✅"
          : "Not Yet ⏳";

        const message = `☀️ Good Morning, ${emp.full_name}!\n\n📋 Pending Tasks: ${pendingTasks || 0}\n🔴 High Priority:\n${taskList}\n\n📍 Attendance: ${attendanceStatus}\n\nReply HELP to see all commands.`;

        const phone = emp.whatsapp_number.replace(/[\s+\-()]/g, "");

        const res = await fetch(`${GRAPH_API_BASE}/${phoneNumberId}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: phone,
            type: "text",
            text: { body: message },
          }),
        });

        if (res.ok) {
          sentCount++;
          // Log to whatsapp_logs
          await supabase.from("whatsapp_logs").insert({
            user_id: emp.id,
            direction: "outbound",
            message_type: "text",
            content: message,
            status: "sent",
          });
        }
      } catch (err) {
        console.error(`[DailyDigest] Error for user ${emp.id}:`, err);
      }
    }

    return new Response(
      JSON.stringify({ success: true, sent: sentCount, total: employees.length }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[DailyDigest] Fatal error:", err);
    return new Response(
      JSON.stringify({ success: false, error: String(err) }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
