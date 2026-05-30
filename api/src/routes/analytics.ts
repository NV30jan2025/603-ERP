// ============================================
// Analytics Routes — GET /api/v1/analytics/*
// ============================================
// Provides aggregated, read-only summary endpoints.
// All queries are scoped by the API key's location_id.
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import type { ApiContext } from "../types/index.js";

const analytics = new Hono();

// ──────────────────────────────────────────────
// Helper: build month boundaries for filtering
// ──────────────────────────────────────────────
function getMonthBounds(monthParam?: string): { start: string; end: string } {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth(); // 0-indexed

  if (monthParam) {
    // Expected format: "2026-05"
    const [y, m] = monthParam.split("-").map(Number);
    if (y && m) {
      year = y;
      month = m - 1;
    }
  }

  const start = new Date(year, month, 1).toISOString();
  const end = new Date(year, month + 1, 1).toISOString();
  return { start, end };
}

/**
 * GET /api/v1/analytics/attendance-summary
 * Returns attendance counts for a month: total check-ins, unique users, avg hours.
 * Supports: ?location_id= &month=2026-05
 */
analytics.get("/attendance-summary", scopeGuard("read:analytics"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const supabase = getSupabase();
  const { start, end } = getMonthBounds(c.req.query("month"));

  let query = supabase
    .from("attendance_logs")
    .select("id, user_id, check_in, check_out, status")
    .gte("check_in", start)
    .lt("check_in", end);

  // ── Location scoping ──
  const locationId = apiCtx.locationId || c.req.query("location_id") || null;
  if (locationId) {
    query = query.eq("location_id", locationId);
  }

  const { data, error } = await query;

  if (error) {
    return c.json({ success: false, data: null, error: error.message }, 500);
  }

  const logs = data || [];
  const uniqueUsers = new Set(logs.map((l) => l.user_id)).size;
  const totalCheckIns = logs.length;

  // Compute average hours for logs that have both check_in and check_out
  let totalHours = 0;
  let completedSessions = 0;
  for (const log of logs) {
    if (log.check_in && log.check_out) {
      const hours =
        (new Date(log.check_out).getTime() - new Date(log.check_in).getTime()) / 3_600_000;
      if (hours > 0 && hours < 24) {
        totalHours += hours;
        completedSessions++;
      }
    }
  }

  const avgHoursPerSession = completedSessions > 0 ? +(totalHours / completedSessions).toFixed(2) : 0;

  // Status breakdown
  const statusCounts: Record<string, number> = {};
  for (const log of logs) {
    statusCounts[log.status] = (statusCounts[log.status] || 0) + 1;
  }

  return c.json({
    success: true,
    data: {
      period: { start, end },
      total_check_ins: totalCheckIns,
      unique_users: uniqueUsers,
      completed_sessions: completedSessions,
      avg_hours_per_session: avgHoursPerSession,
      status_breakdown: statusCounts,
    },
    meta: { total: totalCheckIns, page: 1, per_page: totalCheckIns, location_id: locationId },
    error: null,
  });
});

/**
 * GET /api/v1/analytics/task-completion
 * Task counts grouped by status for the API key's location.
 * Supports: ?location_id=
 */
analytics.get("/task-completion", scopeGuard("read:analytics"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const supabase = getSupabase();

  const locationId = apiCtx.locationId || c.req.query("location_id") || null;

  let query = supabase
    .from("tasks")
    .select("id, status, priority");

  if (locationId) {
    query = query.eq("location_id", locationId);
  }

  const { data, error } = await query;

  if (error) {
    return c.json({ success: false, data: null, error: error.message }, 500);
  }

  const tasks = data || [];
  const total = tasks.length;

  // Status breakdown
  const byStatus: Record<string, number> = {};
  for (const t of tasks) {
    byStatus[t.status] = (byStatus[t.status] || 0) + 1;
  }

  // Priority breakdown
  const byPriority: Record<string, number> = {};
  for (const t of tasks) {
    byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
  }

  const completedCount = byStatus["completed"] || 0;
  const completionRate = total > 0 ? +((completedCount / total) * 100).toFixed(1) : 0;

  return c.json({
    success: true,
    data: {
      total_tasks: total,
      completion_rate_pct: completionRate,
      by_status: byStatus,
      by_priority: byPriority,
    },
    meta: { total, page: 1, per_page: total, location_id: locationId },
    error: null,
  });
});

/**
 * GET /api/v1/analytics/leave-summary
 * Leave request counts grouped by type and status for a month.
 * Supports: ?location_id= &month=2026-05
 */
analytics.get("/leave-summary", scopeGuard("read:analytics"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const supabase = getSupabase();
  const { start, end } = getMonthBounds(c.req.query("month"));

  // Leaves are scoped through their user's location
  let query = supabase
    .from("leave_requests")
    .select("id, user_id, leave_type, status, user:users!leave_requests_user_id_fkey(location_id)")
    .gte("created_at", start)
    .lt("created_at", end);

  const { data, error } = await query;

  if (error) {
    return c.json({ success: false, data: null, error: error.message }, 500);
  }

  let leaves = data || [];

  // Filter by location using the joined user data
  const locationId = apiCtx.locationId || c.req.query("location_id") || null;
  if (locationId) {
    leaves = leaves.filter((l: any) => {
      const userLoc = Array.isArray(l.user) ? l.user[0]?.location_id : l.user?.location_id;
      return userLoc === locationId;
    });
  }

  const total = leaves.length;

  // By type
  const byType: Record<string, number> = {};
  for (const l of leaves) {
    const type = (l as any).leave_type || "unknown";
    byType[type] = (byType[type] || 0) + 1;
  }

  // By status
  const byStatus: Record<string, number> = {};
  for (const l of leaves) {
    byStatus[l.status] = (byStatus[l.status] || 0) + 1;
  }

  return c.json({
    success: true,
    data: {
      period: { start, end },
      total_requests: total,
      by_type: byType,
      by_status: byStatus,
    },
    meta: { total, page: 1, per_page: total, location_id: locationId },
    error: null,
  });
});

// ──────────────────────────────────────────────
// Occupancy & Location Analytics Endpoints
// ──────────────────────────────────────────────

/**
 * GET /api/v1/analytics/occupancy-summary
 * Monthly per-location occupancy summary.
 * Supports: ?location_id= &month= &year=
 */
analytics.get("/occupancy-summary", scopeGuard("read:analytics"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const supabase = getSupabase();

  const monthParam = c.req.query("month");
  const yearParam = c.req.query("year");
  const locationIdParam = c.req.query("location_id");
  const locationId = apiCtx.locationId || locationIdParam || null;

  // Build month bounds
  const now = new Date();
  const year = yearParam ? parseInt(yearParam, 10) : (monthParam ? parseInt(monthParam.split("-")[0], 10) : now.getFullYear());
  const month = monthParam ? parseInt(monthParam.split("-")[1] || monthParam, 10) - 1 : now.getMonth();
  const start = new Date(year, month, 1).toISOString();
  const end = new Date(year, month + 1, 1).toISOString();

  let query = supabase
    .from("occupancy_logs")
    .select("*")
    .gte("timestamp", start)
    .lt("timestamp", end);

  if (locationId) {
    query = query.eq("location_id", locationId);
  }

  const { data, error } = await query;

  if (error) {
    return c.json({ success: false, data: null, error: error.message }, 500);
  }

  const logs = data || [];

  if (logs.length === 0) {
    return c.json({
      success: true,
      data: {
        period: { start, end },
        avg_occupancy_percent: 0,
        peak_occupancy_percent: 0,
        peak_day: null,
        lowest_occupancy_day: null,
        days_above_80_percent: 0,
        days_below_20_percent: 0,
      },
      meta: { total: 0, page: 1, per_page: logs.length, location_id: locationId },
      error: null,
    });
  }

  // Aggregate by day
  const dayMap = new Map<string, number[]>();
  for (const log of logs) {
    const day = log.timestamp.split("T")[0];
    if (!dayMap.has(day)) dayMap.set(day, []);
    dayMap.get(day)!.push(log.occupancy_percent);
  }

  let peakPercent = 0;
  let peakDay = "";
  let lowestPercent = 100;
  let lowestDay = "";
  let daysAbove80 = 0;
  let daysBelow20 = 0;
  let totalPercent = 0;
  let totalEntries = 0;

  for (const [day, percents] of dayMap) {
    const dayMax = Math.max(...percents);
    const dayAvg = percents.reduce((a, b) => a + b, 0) / percents.length;
    totalPercent += dayAvg;
    totalEntries++;

    if (dayMax > peakPercent) {
      peakPercent = dayMax;
      peakDay = day;
    }
    if (dayAvg < lowestPercent) {
      lowestPercent = dayAvg;
      lowestDay = day;
    }
    if (dayMax > 80) daysAbove80++;
    if (dayAvg < 20) daysBelow20++;
  }

  return c.json({
    success: true,
    data: {
      period: { start, end },
      avg_occupancy_percent: totalEntries > 0 ? +(totalPercent / totalEntries).toFixed(2) : 0,
      peak_occupancy_percent: +peakPercent.toFixed(2),
      peak_day: peakDay,
      lowest_occupancy_day: lowestDay,
      days_above_80_percent: daysAbove80,
      days_below_20_percent: daysBelow20,
    },
    meta: { total: logs.length, page: 1, per_page: logs.length, location_id: locationId },
    error: null,
  });
});

/**
 * GET /api/v1/analytics/occupancy-heatmap
 * Hourly occupancy averages grouped by day of week.
 * Returns data for building a heatmap grid.
 * Supports: ?location_id= &from= &to=
 */
analytics.get("/occupancy-heatmap", scopeGuard("read:analytics"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const supabase = getSupabase();
  const locationIdParam = c.req.query("location_id");
  const locationId = apiCtx.locationId || locationIdParam || null;

  let query = supabase
    .from("occupancy_logs")
    .select("timestamp, occupancy_percent");

  if (locationId) {
    query = query.eq("location_id", locationId);
  }

  const from = c.req.query("from");
  const to = c.req.query("to");
  if (from) query = query.gte("timestamp", `${from}T00:00:00`);
  if (to) query = query.lte("timestamp", `${to}T23:59:59`);

  const { data, error } = await query;

  if (error) {
    return c.json({ success: false, data: null, error: error.message }, 500);
  }

  const logs = data || [];
  const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  // Group by (dayOfWeek, hour)
  const buckets = new Map<string, number[]>();
  for (const log of logs) {
    const d = new Date(log.timestamp);
    const day = dayNames[d.getDay()];
    const hour = d.getHours();
    const key = `${day}|${hour}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(log.occupancy_percent);
  }

  const heatmap = [];
  for (const [key, values] of buckets) {
    const [day, hourStr] = key.split("|");
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    heatmap.push({ day, hour: parseInt(hourStr, 10), avg_occupancy: +avg.toFixed(2) });
  }

  // Sort by day order then hour
  const dayOrder = Object.fromEntries(dayNames.map((d, i) => [d, i]));
  heatmap.sort((a, b) => (dayOrder[a.day] - dayOrder[b.day]) || (a.hour - b.hour));

  return c.json({
    success: true,
    data: heatmap,
    meta: { total: heatmap.length, page: 1, per_page: heatmap.length, location_id: locationId },
    error: null,
  });
});

/**
 * GET /api/v1/analytics/location-comparison
 * All locations side-by-side comparison.
 * Returns avg/peak occupancy and check-in counts.
 * Supports: ?from= &to=
 */
analytics.get("/location-comparison", scopeGuard("read:analytics"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const supabase = getSupabase();

  const from = c.req.query("from");
  const to = c.req.query("to");

  // Get active locations (restricted to bound location if scoped)
  let locQuery = supabase
    .from("locations")
    .select("id, name, total_capacity")
    .eq("is_active", true);

  if (apiCtx.locationId) {
    locQuery = locQuery.eq("id", apiCtx.locationId);
  }

  const { data: allLocations, error: locError } = await locQuery;

  if (locError) {
    return c.json({ success: false, data: null, error: locError.message }, 500);
  }

  // Get occupancy logs
  let occQuery = supabase
    .from("occupancy_logs")
    .select("location_id, occupancy_percent");

  if (from) occQuery = occQuery.gte("timestamp", `${from}T00:00:00`);
  if (to) occQuery = occQuery.lte("timestamp", `${to}T23:59:59`);

  const { data: occLogs } = await occQuery;

  // Get attendance counts
  let attQuery = supabase
    .from("attendance_logs")
    .select("location_id, id");

  if (from) attQuery = attQuery.gte("check_in", `${from}T00:00:00`);
  if (to) attQuery = attQuery.lte("check_in", `${to}T23:59:59`);

  const { data: attLogs } = await attQuery;

  // Get employee counts per location
  const { data: empData } = await supabase
    .from("users")
    .select("location_id")
    .eq("is_active", true);

  // Aggregate
  const result = (allLocations || []).map((loc) => {
    const locOcc = (occLogs || []).filter((o) => o.location_id === loc.id);
    const locAtt = (attLogs || []).filter((a) => a.location_id === loc.id);
    const locEmp = (empData || []).filter((e) => e.location_id === loc.id);

    const avgOcc = locOcc.length > 0
      ? +(locOcc.reduce((sum, o) => sum + o.occupancy_percent, 0) / locOcc.length).toFixed(2)
      : 0;
    const peakOcc = locOcc.length > 0
      ? +Math.max(...locOcc.map((o) => o.occupancy_percent)).toFixed(2)
      : 0;

    return {
      location_id: loc.id,
      name: loc.name,
      avg_occupancy: avgOcc,
      peak_occupancy: peakOcc,
      total_checkins: locAtt.length,
      total_employees: locEmp.length,
    };
  });

  // Sort by avg occupancy descending
  result.sort((a, b) => b.avg_occupancy - a.avg_occupancy);

  return c.json({
    success: true,
    data: result,
    meta: { total: result.length, page: 1, per_page: result.length, location_id: null },
    error: null,
  });
});

export default analytics;
