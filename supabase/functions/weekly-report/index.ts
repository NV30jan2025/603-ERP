// ============================================
// Supabase Edge Function: Weekly Manager Report
// ============================================
// Scheduled via pg_cron at 09:00 IST (03:30 UTC)
// every Monday. Sends weekly summary to managers.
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

    // Get all active managers who opted in
    const { data: managers } = await supabase
      .from("users")
      .select("id, full_name, whatsapp_number, whatsapp_opted_in, location_id")
      .in("role", ["manager", "admin"])
      .eq("is_active", true)
      .eq("whatsapp_opted_in", true)
      .not("whatsapp_number", "is", null)
      .not("location_id", "is", null);

    if (!managers || managers.length === 0) {
      return new Response(JSON.stringify({ success: true, sent: 0 }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    let sentCount = 0;
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fromDate = weekAgo.toISOString().split("T")[0];
    const toDate = now.toISOString().split("T")[0];

    for (const mgr of managers) {
      try {
        const locationId = mgr.location_id;

        // Get location name
        const { data: location } = await supabase
          .from("locations")
          .select("name")
          .eq("id", locationId)
          .single();

        const locationName = location?.name || "Unknown Location";

        // Count active employees at location
        const { count: totalEmployees } = await supabase
          .from("users")
          .select("id", { count: "exact", head: true })
          .eq("location_id", locationId)
          .eq("is_active", true);

        // Attendance in last 7 days
        const { count: attendanceCount } = await supabase
          .from("attendance_logs")
          .select("id", { count: "exact", head: true })
          .eq("location_id", locationId)
          .gte("check_in", `${fromDate}T00:00:00`)
          .lte("check_in", `${toDate}T23:59:59`);

        const empCount = totalEmployees || 1;
        const attendancePercent = Math.min(100, +((attendanceCount || 0) / (empCount * 7) * 100).toFixed(1));

        // Tasks in last 7 days
        const { data: tasks } = await supabase
          .from("tasks")
          .select("status")
          .eq("location_id", locationId)
          .gte("created_at", `${fromDate}T00:00:00`);

        const totalTasks = tasks?.length || 0;
        const completedTasks = tasks?.filter((t) => t.status === "completed").length || 0;

        // Pending approvals
        const { count: pendingApprovals } = await supabase
          .from("approval_requests")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending");

        const message = `📊 Weekly Report — ${locationName}\n\n👥 Team: ${totalEmployees || 0} employees\n✅ Attendance: ${attendancePercent}%\n📋 Tasks: ${completedTasks}/${totalTasks} completed\n⏳ Pending Approvals: ${pendingApprovals || 0}\n\n${fromDate} to ${toDate}`;

        const phone = mgr.whatsapp_number.replace(/[\s+\-()]/g, "");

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
          await supabase.from("whatsapp_logs").insert({
            user_id: mgr.id,
            direction: "outbound",
            message_type: "text",
            content: message,
            status: "sent",
          });
        }
      } catch (err) {
        console.error(`[WeeklyReport] Error for manager ${mgr.id}:`, err);
      }
    }

    return new Response(
      JSON.stringify({ success: true, sent: sentCount, total: managers.length }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[WeeklyReport] Fatal error:", err);
    return new Response(
      JSON.stringify({ success: false, error: String(err) }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
