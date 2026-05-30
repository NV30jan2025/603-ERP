// ============================================
// Supabase Edge Function: Occupancy Snapshot
// ============================================
// Scheduled via pg_cron every hour.
// Takes a snapshot of current occupancy for each
// active location and inserts into occupancy_logs.
// ============================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Fetch all active locations
    const { data: locations, error: locError } = await supabase
      .from("locations")
      .select("id, name, total_capacity")
      .eq("is_active", true);

    if (locError || !locations || locations.length === 0) {
      return new Response(
        JSON.stringify({ success: true, snapshots: 0, message: "No active locations found" }),
        { headers: { "Content-Type": "application/json" } }
      );
    }

    const today = new Date().toISOString().split("T")[0];
    let snapshotCount = 0;

    for (const location of locations) {
      try {
        // Count currently checked-in employees (no checkout yet today)
        const { count: checkedInCount } = await supabase
          .from("attendance_logs")
          .select("id", { count: "exact", head: true })
          .eq("location_id", location.id)
          .gte("check_in", `${today}T00:00:00`)
          .is("check_out", null);

        const currentCount = checkedInCount || 0;
        const capacity = location.total_capacity || 50;
        const occupancyPercent = capacity > 0
          ? +((currentCount / capacity) * 100).toFixed(2)
          : 0;

        // Determine if this is a peak hour (occupancy > 75%)
        const isPeakHour = occupancyPercent > 75;

        // Insert occupancy snapshot
        await supabase.from("occupancy_logs").insert({
          location_id: location.id,
          total_capacity: capacity,
          checked_in_count: currentCount,
          occupancy_percent: occupancyPercent,
          peak_hour: isPeakHour,
        });

        snapshotCount++;
      } catch (err) {
        console.error(`[OccupancySnapshot] Error for location ${location.id}:`, err);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        snapshots: snapshotCount,
        total_locations: locations.length,
        timestamp: new Date().toISOString(),
      }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("[OccupancySnapshot] Fatal error:", err);
    return new Response(
      JSON.stringify({ success: false, error: String(err) }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});
