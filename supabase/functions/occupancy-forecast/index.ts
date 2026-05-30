// ============================================
// Supabase Edge Function: Predictive Occupancy Forecasting
// ============================================
// On-demand endpoint to forecast hourly occupancy rates.
// Restrict to Managers+ only.
// ============================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // CORS Preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // 1. Authorization check - MUST be Manager+ role
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get user from the JWT
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get user's role from public.users table
    const { data: dbUser, error: dbError } = await supabase
      .from("users")
      .select("role")
      .eq("id", user.id)
      .single();

    if (dbError || !dbUser) {
      return new Response(JSON.stringify({ error: "User profile not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Restrict to Admins/Directors only
    const allowedRoles = ["main_admin", "director"];
    if (!allowedRoles.includes(dbUser.role)) {
      return new Response(JSON.stringify({ error: "Access denied: insufficient permissions" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Parse Query Parameters
    const url = new URL(req.url);
    const locationId = url.searchParams.get("location_id");
    const forecastDaysParam = url.searchParams.get("forecast_days");
    const forecastDays = forecastDaysParam ? parseInt(forecastDaysParam, 10) : 7;

    if (!locationId) {
      return new Response(JSON.stringify({ error: "location_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Fetch past 30 days of occupancy logs
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: logs, error: logsError } = await supabase
      .from("occupancy_logs")
      .select("timestamp, occupancy_percent")
      .eq("location_id", locationId)
      .gte("timestamp", thirtyDaysAgo.toISOString())
      .order("timestamp", { ascending: true });

    if (logsError) {
      throw new Error(`Failed to fetch occupancy logs: ${logsError.message}`);
    }

    // 4. Implement Weighted Moving Average grouped by day_of_week (0-6) and hour (0-23)
    const sumWeightedOccupancy = Array.from({ length: 7 }, () => Array(24).fill(0));
    const sumWeights = Array.from({ length: 7 }, () => Array(24).fill(0));
    const now = new Date();

    if (logs && logs.length > 0) {
      for (const log of logs) {
        const logDate = new Date(log.timestamp);
        // Using IST adjustments for grouping since office operates in IST
        const utcTime = logDate.getTime();
        const istOffset = 5.5 * 60 * 60 * 1000;
        const istDate = new Date(utcTime + istOffset);

        const dayOfWeek = istDate.getUTCDay(); // 0 = Sunday, 1 = Monday, etc.
        const hour = istDate.getUTCHours(); // 0-23

        // Calculate age in days to apply recent weight (last 15 days gets 2x weight)
        const ageInMs = now.getTime() - logDate.getTime();
        const ageInDays = ageInMs / (1000 * 60 * 60 * 24);
        const weight = ageInDays <= 15 ? 2.0 : 1.0;

        sumWeightedOccupancy[dayOfWeek][hour] += Number(log.occupancy_percent) * weight;
        sumWeights[dayOfWeek][hour] += weight;
      }
    }

    // Calculate final predictions per day_of_week and hour
    const predictions = Array.from({ length: 7 }, () => Array(24).fill(0));
    for (let d = 0; d < 7; d++) {
      for (let h = 0; h < 24; h++) {
        if (sumWeights[d][h] > 0) {
          predictions[d][h] = sumWeightedOccupancy[d][h] / sumWeights[d][h];
        } else {
          // Fallback daytime defaults
          if (h >= 9 && h <= 18) {
            predictions[d][h] = d === 0 ? 0 : 35.0; // 35% on weekdays during office hours
          } else {
            predictions[d][h] = 5.0; // 5% during off hours
          }
        }
      }
    }

    // 5. Generate daily forecasts for the requested forecast_days starting from today (in IST)
    const forecast = [];
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const todayIST = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);

    for (let i = 0; i < forecastDays; i++) {
      const forecastDate = new Date(todayIST.getTime());
      forecastDate.setDate(todayIST.getDate() + i);
      
      const dayOfWeek = forecastDate.getUTCDay();
      const dateString = forecastDate.toISOString().split("T")[0];

      const dayPredictions = predictions[dayOfWeek];

      // Calculate 75th percentile threshold
      const sortedVals = [...dayPredictions].sort((a, b) => a - b);
      const p75 = sortedVals[18]; // index 18 is 75th percentile of 24 hours

      const peakHours = [];
      for (let h = 0; h < 24; h++) {
        if (dayPredictions[h] >= p75 && dayPredictions[h] > 15.0) {
          peakHours.push(h);
        }
      }

      const peakOccupancy = Math.max(...dayPredictions);
      const avgOccupancy = dayPredictions.reduce((sum, val) => sum + val, 0) / 24;

      forecast.push({
        date: dateString,
        day_name: dayNames[dayOfWeek],
        predicted_peak_hours: peakHours,
        predicted_peak_occupancy: parseFloat(peakOccupancy.toFixed(1)),
        predicted_avg_occupancy: parseFloat(avgOccupancy.toFixed(1)),
      });
    }

    // 6. Generate smart recommendations based on forecast
    const recommendations = [];
    
    // Find the busiest day of the week
    let busiestDayIndex = 1;
    let maxPeak = 0;
    for (let d = 0; d < 7; d++) {
      const dayMax = Math.max(...predictions[d]);
      if (dayMax > maxPeak) {
        maxPeak = dayMax;
        busiestDayIndex = d;
      }
    }

    const formatHour = (h: number) => {
      const period = h >= 12 ? "PM" : "AM";
      const displayHour = h % 12 === 0 ? 12 : h % 12;
      return `${displayHour} ${period}`;
    };

    recommendations.push(
      `Predicted busiest day is ${dayNames[busiestDayIndex]} with peak occupancy of ${maxPeak.toFixed(1)}%.`
    );

    // Staffing recommendation
    const busiestDayPeakHours = [];
    const busiestDayPredictions = predictions[busiestDayIndex];
    const busiestSorted = [...busiestDayPredictions].sort((a, b) => a - b);
    const busiestP75 = busiestSorted[18];

    for (let h = 0; h < 24; h++) {
      if (busiestDayPredictions[h] >= busiestP75 && busiestDayPredictions[h] > 15.0) {
        busiestDayPeakHours.push(h);
      }
    }

    if (busiestDayPeakHours.length > 0) {
      const startHour = busiestDayPeakHours[0];
      const endHour = busiestDayPeakHours[busiestDayPeakHours.length - 1] + 1;
      recommendations.push(
        `Staffing: Consider additional community managers on ${dayNames[busiestDayIndex]}s between ${formatHour(startHour)} and ${formatHour(endHour)}.`
      );
    }

    recommendations.push(
      "HVAC Optimization: Reduce climate control capacity after 6:30 PM on weekdays and Saturdays, and run on Eco mode on Sundays."
    );

    return new Response(
      JSON.stringify({
        location_id: locationId,
        forecast,
        recommendations,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );

  } catch (error) {
    console.error("[Occupancy Forecast Error]:", error);
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
