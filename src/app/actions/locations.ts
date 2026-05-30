

import { createAdminClient } from "@/lib/supabase/admin";

import { type DbLocation } from "@/types";
import { canAccessLocation, getScopedLocationId, requirePermission, requireSession } from "@/lib/auth/authorization";

/**
 * Fetch all active locations
 */
export async function getLocations() {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "locations:read");
  
  let query = supabase
    .from("locations")
    .select("*")
    .is("deleted_at", null)
    .order("name", { ascending: true });

  // Only scope locations for managers or other roles that should be strictly tied to a single hub
  const scopedLocation = getScopedLocationId(session.user);
  if (scopedLocation && session.user.role !== "employee" && session.user.role !== "community_manager") {
    query = query.eq("id", scopedLocation);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching locations:", error);
    return [];
  }

  return data as DbLocation[];
}

/**
 * Create a new location
 */
export async function createLocation(locationData: any) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "locations:create");
  
  const { data, error } = await supabase
    .from("locations")
    .insert({
      ...locationData,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating location:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session?.user?.id,
    action: "create",
    entity_type: "location",
    entity_id: data.id,
    new_values: data,
  });


  return data;
}

/**
 * Update an existing location
 */
export async function updateLocation(id: string, locationData: any) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "locations:update");
  if (!canAccessLocation(session.user, id)) {
    throw new Error("Location access denied");
  }
  
  const { data: oldData } = await supabase
    .from("locations")
    .select("*")
    .eq("id", id)
    .single();

  const { data, error } = await supabase
    .from("locations")
    .update(locationData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating location:", error);
    throw new Error(error.message);
  }

  // Record capacity/occupancy history if either value changed
  const capacityChanged = oldData?.capacity !== data?.capacity;
  const occupiedChanged = oldData?.occupied_seats !== data?.occupied_seats;
  if (capacityChanged || occupiedChanged) {
    await supabase.from("location_capacity_history").insert({
      location_id: id,
      changed_by: session.user.id,
      old_capacity: oldData?.capacity ?? null,
      new_capacity: data?.capacity ?? null,
      old_occupied_seats: oldData?.occupied_seats ?? null,
      new_occupied_seats: data?.occupied_seats ?? null,
    });
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session?.user?.id,
    action: "update",
    entity_type: "location",
    entity_id: id,
    old_values: oldData,
    new_values: data,
  });

  return data;
}

/**
 * Soft delete a location
 */
export async function deleteLocation(id: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "locations:delete");
  if (!canAccessLocation(session.user, id)) {
    throw new Error("Location access denied");
  }
  
  const { error } = await supabase
    .from("locations")
    .update({ deleted_at: new Date().toISOString(), is_active: false })
    .eq("id", id);

  if (error) {
    console.error("Error deleting location:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session?.user?.id,
    action: "delete",
    entity_type: "location",
    entity_id: id,
  });


  return { success: true };
}

export async function assignUserToLocation(locationId: string, userId: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "locations:update");
  if (!canAccessLocation(session.user, locationId)) {
    throw new Error("Location access denied");
  }

  const { error } = await supabase.from("location_user_assignments").upsert(
    {
      location_id: locationId,
      user_id: userId,
      assigned_by: session.user.id,
    },
    { onConflict: "location_id,user_id" }
  );

  if (error) {
    console.error("Error assigning user to location:", error);
    throw new Error(error.message);
  }

  await supabase.from("users").update({ location_id: locationId }).eq("id", userId);

  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "location_assignment",
    entity_type: "location",
    entity_id: locationId,
    new_values: { user_id: userId },
  });


  return { success: true };
}

export async function getLocationOperationsSummary(locationId: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "locations:read");
  if (!canAccessLocation(session.user, locationId)) {
    throw new Error("Location access denied");
  }

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const [attendance, tasks, reports, users] = await Promise.all([
    supabase
      .from("attendance_logs")
      .select("*", { count: "exact", head: true })
      .eq("location_id", locationId)
      .eq("date", today),
    supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("location_id", locationId)
      .in("status", ["pending", "in_progress", "reviewed"]),
    supabase
      .from("reports")
      .select("*", { count: "exact", head: true })
      .eq("location_id", locationId)
      .eq("status", "submitted"),
    supabase
      .from("users")
      .select("*", { count: "exact", head: true })
      .eq("location_id", locationId)
      .eq("is_active", true),
  ]);

  return {
    attendanceToday: attendance.count ?? 0,
    activeTasks: tasks.count ?? 0,
    pendingReports: reports.count ?? 0,
    assignedUsers: users.count ?? 0,
  };
}
