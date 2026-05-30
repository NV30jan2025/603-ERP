// ============================================
// Location Routes — GET /api/v1/locations/*
// ============================================
// Location management, occupancy tracking, and
// per-location employee & attendance views.
// ============================================

import { Hono } from "hono";
import { scopeGuard } from "../middleware/scopeGuard.js";
import { getSupabase } from "../lib/supabase.js";
import { parsePagination } from "../lib/pagination.js";
import type { ApiContext } from "../types/index.js";

const locations = new Hono();

/**
 * GET /api/v1/locations
 * List all locations with capacity info.
 * Supports: ?city= &is_active=
 */
locations.get("/", scopeGuard("read:locations"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  let query = supabase
    .from("locations")
    .select("id, name, address, city, lat, lng, total_capacity, is_active", { count: "exact" });

  // ── Location scoping ──
  if (apiCtx.locationId) {
    query = query.eq("id", apiCtx.locationId);
  }

  // ── Optional filters ──
  const city = c.req.query("city");
  if (city) query = query.ilike("city", `%${city}%`);

  const isActive = c.req.query("is_active");
  if (isActive !== undefined && isActive !== "") {
    query = query.eq("is_active", isActive === "true");
  }

  // ── Pagination ──
  query = query.range(offset, offset + perPage - 1).order("name");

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
 * GET /api/v1/locations/:id
 * Single location detail with live occupancy info.
 * Returns current checked-in count and total employees assigned.
 */
locations.get("/:id", scopeGuard("read:locations"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const locationId = c.req.param("id");
  const supabase = getSupabase();

  // ── Verify location access ──
  if (apiCtx.locationId && apiCtx.locationId !== locationId) {
    return c.json({ success: false, data: null, error: "Location not found" }, 404);
  }

  const { data: location, error } = await supabase
    .from("locations")
    .select("*")
    .eq("id", locationId)
    .single();

  if (error || !location) {
    return c.json({ success: false, data: null, error: "Location not found" }, 404);
  }

  // Get live checked-in count
  const today = new Date().toISOString().split("T")[0];
  const { count: checkedInCount } = await supabase
    .from("attendance_logs")
    .select("id", { count: "exact", head: true })
    .eq("location_id", locationId)
    .gte("check_in", `${today}T00:00:00`)
    .is("check_out", null);

  // Get total employees assigned
  const { count: totalEmployees } = await supabase
    .from("users")
    .select("id", { count: "exact", head: true })
    .eq("location_id", locationId)
    .eq("is_active", true);

  const currentCheckedIn = checkedInCount ?? 0;
  const capacity = location.total_capacity || 50;
  const occupancyPercent = capacity > 0 ? +((currentCheckedIn / capacity) * 100).toFixed(2) : 0;

  return c.json({
    success: true,
    data: {
      ...location,
      current_checked_in_count: currentCheckedIn,
      current_occupancy_percent: occupancyPercent,
      total_employees_assigned: totalEmployees ?? 0,
    },
    error: null,
  });
});

/**
 * GET /api/v1/locations/:id/occupancy
 * Historical occupancy logs for a location.
 * Supports: ?date= &from= &to= &page= &per_page=
 */
locations.get("/:id/occupancy", scopeGuard("read:occupancy"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const locationId = c.req.param("id");
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  // ── Verify location access ──
  if (apiCtx.locationId && apiCtx.locationId !== locationId) {
    return c.json({ success: false, data: null, error: "Location not found" }, 404);
  }

  let query = supabase
    .from("occupancy_logs")
    .select("id, location_id, timestamp, total_capacity, checked_in_count, occupancy_percent, peak_hour", { count: "exact" })
    .eq("location_id", locationId);

  // ── Date filters ──
  const date = c.req.query("date");
  const from = c.req.query("from");
  const to = c.req.query("to");

  if (date) {
    query = query.gte("timestamp", `${date}T00:00:00`).lt("timestamp", `${date}T23:59:59`);
  } else {
    if (from) query = query.gte("timestamp", `${from}T00:00:00`);
    if (to) query = query.lte("timestamp", `${to}T23:59:59`);
  }

  // ── Pagination ──
  query = query.range(offset, offset + perPage - 1).order("timestamp", { ascending: false });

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
 * GET /api/v1/locations/:id/occupancy/live
 * Real-time occupancy for a location.
 * Returns current checked-in count and calculated occupancy.
 */
locations.get("/:id/occupancy/live", scopeGuard("read:occupancy"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const locationId = c.req.param("id");
  const supabase = getSupabase();

  // ── Verify location access ──
  if (apiCtx.locationId && apiCtx.locationId !== locationId) {
    return c.json({ success: false, data: null, error: "Location not found" }, 404);
  }

  // Get location info
  const { data: location } = await supabase
    .from("locations")
    .select("id, name, total_capacity")
    .eq("id", locationId)
    .single();

  if (!location) {
    return c.json({ success: false, data: null, error: "Location not found" }, 404);
  }

  // Get live checked-in count
  const today = new Date().toISOString().split("T")[0];
  const { count: checkedInCount } = await supabase
    .from("attendance_logs")
    .select("id", { count: "exact", head: true })
    .eq("location_id", locationId)
    .gte("check_in", `${today}T00:00:00`)
    .is("check_out", null);

  const currentlyCheckedIn = checkedInCount ?? 0;
  const capacity = location.total_capacity || 50;
  const occupancyPercent = capacity > 0 ? +((currentlyCheckedIn / capacity) * 100).toFixed(2) : 0;

  return c.json({
    success: true,
    data: {
      location_id: location.id,
      location_name: location.name,
      total_capacity: capacity,
      currently_checked_in: currentlyCheckedIn,
      occupancy_percent: occupancyPercent,
      last_updated: new Date().toISOString(),
    },
    error: null,
  });
});

/**
 * GET /api/v1/locations/:id/employees
 * All employees assigned to a location.
 * Supports: ?role= &is_active= &page= &per_page=
 */
locations.get("/:id/employees", scopeGuard("read:users"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const locationId = c.req.param("id");
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  // ── Verify location access ──
  if (apiCtx.locationId && apiCtx.locationId !== locationId) {
    return c.json({ success: false, data: null, error: "Location not found" }, 404);
  }

  let query = supabase
    .from("users")
    .select("id, email, full_name, role, location_id, is_active", { count: "exact" })
    .eq("location_id", locationId);

  // ── Optional filters ──
  const role = c.req.query("role");
  if (role) query = query.eq("role", role);

  const isActive = c.req.query("is_active");
  if (isActive !== undefined && isActive !== "") {
    query = query.eq("is_active", isActive === "true");
  }

  // ── Pagination ──
  query = query.range(offset, offset + perPage - 1).order("full_name");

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
    meta: { total: count ?? 0, page, per_page: perPage, location_id: locationId },
    error: null,
  });
});

/**
 * GET /api/v1/locations/:id/attendance
 * Attendance logs for all employees at a location.
 * Supports: ?date= &status= &page= &per_page=
 */
locations.get("/:id/attendance", scopeGuard("read:attendance"), async (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;
  const locationId = c.req.param("id");
  const { page, perPage, offset } = parsePagination(c.req.query());
  const supabase = getSupabase();

  // ── Verify location access ──
  if (apiCtx.locationId && apiCtx.locationId !== locationId) {
    return c.json({ success: false, data: null, error: "Location not found" }, 404);
  }

  let query = supabase
    .from("attendance_logs")
    .select("*, user:users(id, full_name, email)", { count: "exact" })
    .eq("location_id", locationId);

  // ── Optional filters ──
  const date = c.req.query("date");
  if (date) {
    query = query.gte("check_in", `${date}T00:00:00`).lt("check_in", `${date}T23:59:59`);
  }

  const status = c.req.query("status");
  if (status) query = query.eq("status", status);

  // ── Pagination ──
  query = query.range(offset, offset + perPage - 1).order("check_in", { ascending: false });

  const { data, count, error } = await query;

  if (error) {
    if (error.code === "PGRST103" || error.message.includes("range not satisfiable")) {
      return c.json({
        success: true,
        data: [],
        meta: { total: 0, page, per_page: perPage, location_id: locationId },
        error: null,
      });
    }
    return c.json({ success: false, data: null, error: error.message }, 500);
  }

  return c.json({
    success: true,
    data,
    meta: { total: count ?? 0, page, per_page: perPage, location_id: locationId },
    error: null,
  });
});

export default locations;
