


import { createAdminClient } from "@/lib/supabase/admin";
import {
  canAccessLocation,
  getScopedLocationId,
  requirePermission,
  requireSession,
} from "@/lib/auth/authorization";
import { notifyRoles } from "./notifications";
import { submitReport } from "./reports";
import { processApproval } from "./workflow";
import type { AttendanceStatus } from "@/types";

interface AttendanceFilters {
  userId?: string;
  startDate?: string;
  endDate?: string;
  locationId?: string;
  role?: string;
  employeeName?: string;
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // metres
  const phi1 = lat1 * Math.PI/180;
  const phi2 = lat2 * Math.PI/180;
  const deltaPhi = (lat2-lat1) * Math.PI/180;
  const deltaLambda = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(deltaPhi/2) * Math.sin(deltaPhi/2) +
            Math.cos(phi1) * Math.cos(phi2) *
            Math.sin(deltaLambda/2) * Math.sin(deltaLambda/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // in metres
}

interface GeolocationPoint {
  latitude?: number;
  longitude?: number;
}

interface CheckInInput extends GeolocationPoint {
  notes?: string;
  location_id?: string;
  ip_address?: string;
  ip_latitude?: number;
  ip_longitude?: number;
  ip_city?: string;
}

interface CheckOutInput extends GeolocationPoint {
  notes?: string;
}

interface MarkAttendanceInput extends GeolocationPoint {
  user_id: string;
  location_id: string;
  status: AttendanceStatus;
  notes?: string;
  check_in?: string;
  check_out?: string;
  reason?: string;
}

function getTodayDateString() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function deriveCheckInStatus(dateIso: string): AttendanceStatus {
  const date = new Date(dateIso);
  const hours = date.getHours();
  const minutes = date.getMinutes();
  if (hours > 9 || (hours === 9 && minutes > 45)) {
    return "late";
  }
  return "present";
}

export async function getTodayAttendance(locationId?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:read");
  const today = getTodayDateString();

  let query = supabase
    .from("attendance_logs")
    .select(`
      *,
      users (id, full_name, role),
      locations (id, name)
    `)
    .eq("date", today)
    .order("created_at", { ascending: false });

  const scopedLocation = getScopedLocationId(session.user);
  if (scopedLocation) {
    query = query.eq("location_id", scopedLocation);
  } else if (locationId) {
    query = query.eq("location_id", locationId);
  }

  if (session.user.role === "employee") {
    query = query.eq("user_id", session.user.id);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching today's attendance:", error);
    return [];
  }

  return data ?? [];
}

export async function checkInAttendance(input: CheckInInput = {}) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:create");

  const now = new Date().toISOString();
  const today = getTodayDateString();
  
  const locationId = input.location_id;

  if (!locationId) {
    throw new Error("Workspace branch assignment is required for check-in. Please contact HR to assign you a workspace.");
  }
  if (!canAccessLocation(session.user, locationId)) {
    throw new Error("You do not have permission to access this workspace branch.");
  }

  // ── Geofence & Anti-Spoofing Verification ──
  const { data: location } = await supabase
    .from("locations")
    .select("id, name, lat, lng")
    .eq("id", locationId)
    .single();

  let isVerified = true;
  let ipSpoofAlert = "";
  let ipDistance = 0;

  if (location?.lat !== null && location?.lng !== null && location?.lat !== undefined && location?.lng !== undefined) {
    if (input.latitude === undefined || input.longitude === undefined || input.latitude === null || input.longitude === null) {
      throw new Error("GPS coordinates are required to check-in to a physical branch workspace.");
    }

    const distance = calculateDistance(
      Number(input.latitude),
      Number(input.longitude),
      Number(location.lat),
      Number(location.lng)
    );

    // 100 meter geofence radius
    if (distance > 100) {
      throw new Error(`Geofence violation: You are physically located too far from ${location.name} (Distance: ${Math.round(distance)}m). Maximum allowed radius is 100m.`);
    }

    // IP Geolocation Anti-Spoofing check
    if (input.ip_latitude !== undefined && input.ip_longitude !== undefined && input.ip_latitude !== null && input.ip_longitude !== null) {
      ipDistance = calculateDistance(
        Number(input.latitude),
        Number(input.longitude),
        Number(input.ip_latitude),
        Number(input.ip_longitude)
      );
      // If IP location is more than 150km away from GPS, trigger anti-spoofing alert
      if (ipDistance > 150000) {
        isVerified = false;
        ipSpoofAlert = `[Anti-Spoofing Alert: Browser GPS vs IP Geolocation mismatch. GPS: ${Number(input.latitude).toFixed(4)}, ${Number(input.longitude).toFixed(4)} | IP: ${Number(input.ip_latitude).toFixed(4)}, ${Number(input.ip_longitude).toFixed(4)} (${input.ip_city || "Unknown City"}) | Delta: ${Math.round(ipDistance / 1000)}km]`;
        
        try {
          await notifyRoles(["manager", "admin", "main_admin"], {
            title: "Geofence Spoofing Attempt Detected",
            message: `${session.user.name || "Employee"} checked in at ${location.name} but GPS and IP Geolocation differ by ${Math.round(ipDistance / 1000)}km.`,
            type: "warning",
            actionUrl: "/dashboard/attendance",
          }, location.id);
        } catch (err) {
          console.error("Failed to send spoofing alert notification:", err);
        }
      }
    }
  }

  const status = deriveCheckInStatus(now);
  const combinedNotes = [input.notes, ipSpoofAlert].filter(Boolean).join(" | ") || null;

  const { data: existing } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("user_id", session.user.id)
    .eq("date", today)
    .maybeSingle();

  if (existing?.check_in) {
    throw new Error("You have already checked in for today. Multiple check-ins are not permitted.");
  }

  let attendanceLogId: string;
  if (existing) {
    const updatePayload: any = {
      location_id: locationId,
      status,
      notes: combinedNotes ?? existing.notes,
      check_in: existing.check_in ?? now,
      verified: isVerified,
    };

    if (input.latitude !== undefined) updatePayload.check_in_latitude = input.latitude;
    if (input.longitude !== undefined) updatePayload.check_in_longitude = input.longitude;

    const { data: updatedLog, error: updateError } = await supabase
      .from("attendance_logs")
      .update(updatePayload)
      .eq("id", existing.id)
      .select("*")
      .single();

    if (updateError) {
      console.error("Error updating check-in log:", updateError);
      throw new Error(updateError.message);
    }
    attendanceLogId = updatedLog.id;

    if (existing.status !== status) {
      await supabase.from("attendance_status_logs").insert({
        attendance_log_id: updatedLog.id,
        old_status: existing.status,
        new_status: status,
        changed_by: session.user.id,
        change_reason: "Automatic check-in status evaluation",
      });
    }
  } else {
    const insertPayload: any = {
      user_id: session.user.id,
      location_id: locationId,
      date: today,
      status,
      notes: combinedNotes,
      check_in: now,
      verified: isVerified,
    };

    if (input.latitude !== undefined) insertPayload.check_in_latitude = input.latitude;
    if (input.longitude !== undefined) insertPayload.check_in_longitude = input.longitude;

    const { data: createdLog, error: createError } = await supabase
      .from("attendance_logs")
      .insert(insertPayload)
      .select("*")
      .single();

    if (createError) {
      console.error("Error creating check-in log:", createError);
      throw new Error(createError.message);
    }
    attendanceLogId = createdLog.id;

    try {
      await supabase.from("attendance_status_logs").insert({
        attendance_log_id: createdLog.id,
        old_status: null,
        new_status: status,
        changed_by: session.user.id,
        change_reason: "Initial check-in",
      });
    } catch (e) {
      console.warn("Failed to log status change (attendance_status_logs might be missing):", e);
    }
  }

  try {
    const sessionPayload: any = {
      attendance_log_id: attendanceLogId,
      user_id: session.user.id,
      location_id: locationId,
      check_in_time: now,
      notes: combinedNotes,
      status: "checked_in",
    };
    if (input.latitude !== undefined) sessionPayload.check_in_latitude = input.latitude;
    if (input.longitude !== undefined) sessionPayload.check_in_longitude = input.longitude;

    await supabase.from("attendance_sessions").insert(sessionPayload);
  } catch (e) {
    console.warn("Failed to create attendance session (attendance_sessions might be missing):", e);
  }

  // If spoofing detected, log an attendance flag and create alert
  if (!isVerified) {
    try {
      await supabase.from("attendance_flags").insert({
        attendance_log_id: attendanceLogId,
        user_id: session.user.id,
        flag_type: "spoofing",
        description: `Location spoofing alert: GPS vs IP mismatch of ${Math.round(ipDistance / 1000)}km`,
        severity: "high",
        resolved: false
      });

      await notifyRoles(
        ["manager", "hr", "director", "main_admin"],
        {
          title: "Potential Location Spoofing Detected",
          message: `SECURITY: ${session.user.name} checked in at ${location?.name || "Hub"} but IP geolocation mismatch was detected (${Math.round(ipDistance / 1000)}km difference).`,
          type: "warning",
          entityType: "attendance",
          entityId: attendanceLogId,
          actionUrl: "/dashboard/attendance"
        },
        locationId
      );
    } catch (spoofErr) {
      console.warn("Failed to create spoofing flag or notification:", spoofErr);
    }
  }

  // If late, flag it for review
  if (status === "late") {
    try {
      await supabase.from("attendance_flags").insert({
        attendance_log_id: attendanceLogId,
        user_id: session.user.id,
        flag_type: "late",
        description: `Late check-in at ${now}`,
        severity: "medium",
        resolved: false
      });
    } catch (flagErr) {
      console.warn("Failed to create attendance flag (attendance_flags might be missing or schema mismatch):", flagErr);
    }

    // Notify Managers and HR
    try {
      await notifyRoles(
        ["manager", "hr", "director", "main_admin"],
        {
          title: "Late Check-in Detected",
          message: `${session.user.name} checked in late at ${new Date(now).toLocaleTimeString()}. Governance review required.`,
          type: "info",
          entityType: "attendance",
          entityId: attendanceLogId,
          actionUrl: "/dashboard/attendance"
        },
        locationId
      );
    } catch (notifyErr) {
      console.warn("Failed to send late check-in notification:", notifyErr);
    }
  }

  // ── INTERCONNECTION: Check-in → Daily Task Briefing ──
  // Notify the user about their pending task load when they check in
  try {
    const { count: pendingCount } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("assigned_to", session.user.id)
      .in("status", ["pending", "in_progress"]);

    const { count: overdueCount } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("assigned_to", session.user.id)
      .in("status", ["pending", "in_progress"])
      .not("due_date", "is", null)
      .lt("due_date", new Date().toISOString());

    if ((pendingCount ?? 0) > 0) {
      const overduePart = (overdueCount ?? 0) > 0 ? ` (${overdueCount} overdue!)` : "";
      await supabase.from("notifications").insert({
        user_id: session.user.id,
        title: "Good morning – your task briefing",
        message: `You have ${pendingCount} active task${(pendingCount ?? 0) > 1 ? "s" : ""} today${overduePart}. Check your task board.`,
        type: "task_assigned",
        action_url: "/dashboard/tasks",
        entity_type: "task",
      });
    }
  } catch (briefErr) {
    console.warn("Failed to send daily task briefing:", briefErr);
  }

  return { success: true, status };
}

export async function updateAttendanceLocation(locationId: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:update");

  const today = getTodayDateString();

  // 1. Update the main log
  const { data: log, error: logError } = await supabase
    .from("attendance_logs")
    .update({ location_id: locationId })
    .eq("user_id", session.user.id)
    .eq("date", today)
    .select()
    .single();

  if (logError) {
    throw new Error("Failed to update attendance location: " + logError.message);
  }

  // 2. Update the session log if it exists
  try {
    await supabase
      .from("attendance_sessions")
      .update({ location_id: locationId })
      .eq("user_id", session.user.id)
      .eq("attendance_log_id", log.id);
  } catch (e) {
    console.warn("Failed to update attendance session location:", e);
  }

  return { success: true };
}

export async function checkOutAttendance(input: CheckOutInput & { eodMessage?: string } = {}) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:update");

  const nowIso = new Date().toISOString();
  const today = getTodayDateString();
  const eodMessage = input.eodMessage;

  const { data: existing, error: existingError } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("user_id", session.user.id)
    .eq("date", today)
    .single();

  if (existingError || !existing) {
    throw new Error("No check-in record found for today. Please check in first.");
  }

  if (existing.check_out) {
    throw new Error("You have already checked out for today. Multiple check-outs are not permitted.");
  }

  if (!canAccessLocation(session.user, existing.location_id)) {
    throw new Error("You do not have permission to access this workspace branch.");
  }

  const checkInDate = existing.check_in ? new Date(existing.check_in) : null;
  const workedHours = checkInDate ? (new Date(nowIso).getTime() - checkInDate.getTime()) / 3600000 : 0;
  const nextStatus: AttendanceStatus = workedHours > 0 && workedHours < 4 ? "half_day" : existing.status;

  const updatePayload: any = {
    check_out: nowIso,
    notes: input.notes ?? existing.notes,
    status: nextStatus,
  };

  if (input.latitude !== undefined) updatePayload.check_out_latitude = input.latitude;
  if (input.longitude !== undefined) updatePayload.check_out_longitude = input.longitude;

  const { data: updated, error: updateError } = await supabase
    .from("attendance_logs")
    .update(updatePayload)
    .eq("id", existing.id)
    .select("*")
    .single();

  if (updateError) {
    console.error("Error marking checkout:", updateError);
    throw new Error(updateError.message);
  }

  try {
    const { data: activeSession } = await supabase
      .from("attendance_sessions")
      .select("*")
      .eq("attendance_log_id", existing.id)
      .is("check_out_time", null)
      .order("check_in_time", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (activeSession) {
      const sessionUpdate: any = {
        check_out_time: nowIso,
        status: "checked_out",
      };
      if (input.latitude !== undefined) sessionUpdate.check_out_latitude = input.latitude;
      if (input.longitude !== undefined) sessionUpdate.check_out_longitude = input.longitude;

      await supabase
        .from("attendance_sessions")
        .update(sessionUpdate)
        .eq("id", activeSession.id);
    }
  } catch (e) {
    console.warn("Failed to update attendance session (attendance_sessions might be missing):", e);
  }

  if (existing.status !== nextStatus) {
    await supabase.from("attendance_status_logs").insert({
      attendance_log_id: existing.id,
      old_status: existing.status,
      new_status: nextStatus,
      changed_by: session.user.id,
      change_reason: "Auto-adjusted on checkout",
    });
  }

  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "attendance_check_out",
    entity_type: "attendance",
    entity_id: existing.id,
    old_values: existing,
    new_values: updated,
  });



  // 1. Create EOD Report automatically
  if (eodMessage) {
    try {
      await submitReport({
        location_id: existing.location_id,
        report_type: "end_of_day",
        content: eodMessage,
        entries: {
          completed_work: eodMessage,
          notes: "Generated automatically via check-out"
        }
      });
    } catch (e) {
      console.warn("Failed to auto-generate EOD report:", e);
    }

    // 2. Add comment to all in-progress tasks
    try {
      const { data: activeTasks } = await supabase
        .from("tasks")
        .select("id")
        .eq("assigned_to", session.user.id)
        .eq("status", "in_progress");

      if (activeTasks?.length) {
        const comments = activeTasks.map(t => ({
          task_id: t.id,
          user_id: session.user.id,
          comment: `[EOD Update]: ${eodMessage}`
        }));
        await supabase.from("task_comments").insert(comments);
      }
    } catch (e) {
      console.warn("Failed to propagate EOD message to tasks:", e);
    }
  } else {
    // Original fallback: Check if the user has submitted an end_of_day report today
    try {
      const todayStr = getTodayDateString();
      const { data: eodReport } = await supabase
        .from("reports")
        .select("id")
        .eq("user_id", session.user.id)
        .eq("report_type", "end_of_day")
        .gte("created_at", `${todayStr}T00:00:00`)
        .limit(1)
        .maybeSingle();

      if (!eodReport) {
        await supabase.from("notifications").insert({
          user_id: session.user.id,
          title: "End of Day report not submitted",
          message: "You checked out without submitting your End of Day report. Please submit it before leaving.",
          type: "report_reminder",
          action_url: "/dashboard/reports",
          entity_type: "attendance",
          entity_id: existing.id,
        });
      }
    } catch (eodErr) {
      console.warn("Failed to check EOD report on checkout:", eodErr);
    }
  }

  // ── INTERCONNECTION: Checkout → Flag Incomplete Tasks ──
  // Notify user if they have pending tasks that aren't completed
  try {
    const { data: pendingTasks, count } = await supabase
      .from("tasks")
      .select("id, title", { count: "exact" })
      .eq("assigned_to", session.user.id)
      .in("status", ["pending", "in_progress"])
      .not("due_date", "is", null)
      .lte("due_date", new Date().toISOString())
      .limit(3);

    if (count && count > 0) {
      const taskNames = (pendingTasks ?? []).map(t => t.title).join(", ");
      await supabase.from("notifications").insert({
        user_id: session.user.id,
        title: `${count} overdue task${count > 1 ? "s" : ""} pending`,
        message: `You have overdue tasks: ${taskNames}${count > 3 ? "..." : ""}`,
        type: "overdue_task_alert",
        action_url: "/dashboard/tasks",
        entity_type: "task",
      });
    }
  } catch (taskErr) {
    console.warn("Failed to check pending tasks on checkout:", taskErr);
  }

  return { success: true, status: updated.status };
}

export async function markAttendance(attendanceData: MarkAttendanceInput) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:create");

  if (!canAccessLocation(session.user, attendanceData.location_id)) {
    throw new Error("You do not have permission to access this workspace branch.");
  }

  const today = getTodayDateString();

  const { data: existing } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("user_id", attendanceData.user_id)
    .eq("date", today)
    .maybeSingle();

  const isEmployeeManual = session.user.role === "employee";
  const payload: any = {
    user_id: attendanceData.user_id,
    location_id: attendanceData.location_id,
    notes: attendanceData.notes ?? null,
    check_in: attendanceData.check_in ?? existing?.check_in ?? null,
    check_out: attendanceData.check_out ?? existing?.check_out ?? null,
    is_manual: true,
    verified: !isEmployeeManual,
    status: isEmployeeManual ? "pending" : (attendanceData.status || "present"),
    date: today,
  };

  if (attendanceData.latitude !== undefined) payload.check_in_latitude = attendanceData.latitude;
  if (attendanceData.longitude !== undefined) payload.check_in_longitude = attendanceData.longitude;

  let result;
  if (existing) {
    const { data, error } = await supabase
      .from("attendance_logs")
      .update(payload)
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    result = data;
  } else {
    const { data, error } = await supabase.from("attendance_logs").insert(payload).select("*").single();
    if (error) throw new Error(error.message);
    result = data;
  }

  // Handle Workflow for manual logs
  if (isEmployeeManual) {
    try {
      // 1. Create approval request
      const { data: approval, error: approvalError } = await supabase
        .from("approval_requests")
        .insert({
          workflow_type: "manual_attendance",
          entity_type: "attendance_log",
          entity_id: result.id,
          requester_id: session.user.id,
          title: `Manual Attendance: ${(session.user as any).full_name || session.user.name}`,
          description: `Manual log request for ${today}. Requested Status: ${attendanceData.status || "present"}. Reason: ${attendanceData.reason || "Not provided"}`,
          metadata: { requested_status: attendanceData.status || "present" },
          status: "pending",
          current_step: 1,
          total_steps: 1
        })
        .select()
        .single();

      if (approvalError) throw approvalError;

      // 2. Create approval step for HR
      const { error: stepError } = await supabase.from("approval_steps").insert({
        approval_request_id: approval.id,
        step_number: 1,
        approver_role: "hr",
        status: "pending"
      });

      if (stepError) throw stepError;

      // 3. Link approval to log
      await supabase
        .from("attendance_logs")
        .update({ approval_request_id: approval.id })
        .eq("id", result.id);

      // 4. Notify HR
      await notifyRoles(["hr", "manager"], {
        title: "Manual Attendance Approval Required",
        message: `${(session.user as any).full_name || session.user.name} has submitted a manual attendance log for ${today}.`,
        type: "approval_notice"
      });
    } catch (workflowError) {
      console.error("Workflow initialization failed:", workflowError);
      // We don't throw here to avoid failing the log creation itself, 
      // but the log will remain 'pending' and 'unverified'
    }
  }

  if (!existing || existing.status !== result.status) {
    try {
      await supabase.from("attendance_status_logs").insert({
        attendance_log_id: result.id,
        old_status: existing?.status ?? null,
        new_status: result.status,
        changed_by: session.user.id,
        change_reason: "Manual attendance update",
      });
    } catch (e) {
      console.warn("Failed to log status change (attendance_status_logs might be missing):", e);
    }
  }

  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: existing ? "update" : "create",
    entity_type: "attendance",
    entity_id: result.id,
    old_values: existing ?? null,
    new_values: result,
  });


  return result;
}

export async function updateAttendanceStatus(attendanceLogId: string, status: AttendanceStatus, note?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:update");

  const { data: existing } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("id", attendanceLogId)
    .single();

  if (!existing) throw new Error("Attendance log not found");

  const { data: updated, error } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("id", attendanceLogId)
    .single();

  if (!updated) throw new Error("Attendance log not found");

  const { error: updateError } = await supabase
    .from("attendance_logs")
    .update({
      status,
      notes: note ?? updated.notes,
      verified: true, // Any HR update counts as verification
    })
    .eq("id", attendanceLogId);

  if (updateError) throw new Error(updateError.message);

  // If there's an active workflow, we should probably mark it as approved since HR manually edited it
  if (updated.approval_request_id) {
    try {
      // We use a silent approval here to keep the states in sync
      await processApproval(updated.approval_request_id, "approve", "Automatically approved via HR manual override");
    } catch (workflowError) {
      console.warn("Failed to sync workflow status, it might be already processed:", workflowError);
    }
  }

  if (existing.status !== status) {
    await supabase.from("attendance_status_logs").insert({
      attendance_log_id: attendanceLogId,
      old_status: existing.status,
      new_status: status,
      changed_by: session.user.id,
      change_reason: note ?? "Status updated via HR review",
    });
  }

  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "update",
    entity_type: "attendance",
    entity_id: attendanceLogId,
    old_values: existing,
    new_values: updated,
  });

  return { success: true, updated };
}

export async function getAttendanceHistory(
  filtersOrUserId?: AttendanceFilters | string,
  legacyStartDate?: string,
  legacyEndDate?: string
) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:read");

  const filters: AttendanceFilters =
    typeof filtersOrUserId === "string"
      ? {
          userId: filtersOrUserId,
          startDate: legacyStartDate,
          endDate: legacyEndDate,
        }
      : filtersOrUserId ?? {};

  let query = supabase
    .from("attendance_logs")
    .select(`
      *,
      users (id, full_name, role),
      locations (id, name)
    `)
    .order("date", { ascending: false });

  const scopedLocation = getScopedLocationId(session.user);
  if (scopedLocation) {
    query = query.eq("location_id", scopedLocation);
  } else if (filters.locationId) {
    query = query.eq("location_id", filters.locationId);
  }

  if (session.user.role === "employee") {
    query = query.eq("user_id", session.user.id);
  } else if (filters.userId) {
    query = query.eq("user_id", filters.userId);
  }

  if (filters.startDate) {
    query = query.gte("date", filters.startDate);
  }
  if (filters.endDate) {
    query = query.lte("date", filters.endDate);
  }

  if (filters.role) {
    query = query.eq("users.role", filters.role);
  }

  if (filters.employeeName) {
    query = query.ilike("users.full_name", `%${filters.employeeName}%`);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching attendance history:", error);
    return [];
  }

  return data ?? [];
}

export async function getAttendanceSummary(month?: number, year?: number) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:read");

  const targetMonth = month ?? new Date().getMonth() + 1;
  const targetYear = year ?? new Date().getFullYear();
  const startDate = `${targetYear}-${String(targetMonth).padStart(2, "0")}-01`;
  const lastDay = new Date(targetYear, targetMonth, 0).getDate();
  const endDate = `${targetYear}-${String(targetMonth).padStart(2, "0")}-${lastDay}`;

  // Fetch all logs for the period
  let query = supabase
    .from("attendance_logs")
    .select("status, date, location_id, check_in, check_out, locations(name)")
    .gte("date", startDate)
    .lte("date", endDate);

  const scopedLocation = getScopedLocationId(session.user);
  if (scopedLocation) {
    query = query.eq("location_id", scopedLocation);
  }

  if (session.user.role === "employee") {
    query = query.eq("user_id", session.user.id);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching attendance summary:", error);
    return {
      stats: { present: 0, late: 0, absent: 0, half_day: 0, leave: 0 },
      metrics: { efficiency: 0, punctuality: 0, health: 0 },
      daily: [],
      locations: [],
    };
  }

  const rows = data ?? [];
  const stats = {
    present: rows.filter((d) => d.status === "present").length,
    late: rows.filter((d) => d.status === "late").length,
    absent: rows.filter((d) => d.status === "absent").length,
    half_day: rows.filter((d) => d.status === "half_day").length,
    leave: rows.filter((d) => d.status === "leave").length,
  };

  // Efficiency Calculation:
  // Present = 1.0, Late = 0.8, Half Day = 0.5, Absent = 0.0
  const totalWeight = stats.present * 1.0 + stats.late * 0.8 + stats.half_day * 0.5;
  const totalExpected = stats.present + stats.late + stats.half_day + stats.absent;
  const efficiency = totalExpected > 0 ? (totalWeight / totalExpected) * 100 : 0;
  const punctuality = (stats.present + stats.late) > 0 ? (stats.present / (stats.present + stats.late)) * 100 : 0;

  // Workforce Health (Refined: Attendance rate - Missing Check-out penalty)
  const missingCheckOutsCount = rows.filter(l => l.check_in && !l.check_out && l.date < new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })).length;
  const healthBase = totalExpected > 0 ? ((stats.present + stats.late + stats.half_day) / totalExpected) * 100 : 0;
  const healthPenalty = totalExpected > 0 ? (missingCheckOutsCount / totalExpected) * 20 : 0; // Up to 20% penalty for operational gaps
  const health = Math.max(0, healthBase - healthPenalty);

  // Daily Breakdown
  const dailyMap: Record<string, { date: string; present: number; late: number; absent: number; efficiency: number }> = {};
  for (const row of rows) {
    if (!dailyMap[row.date]) {
      dailyMap[row.date] = { date: row.date, present: 0, late: 0, absent: 0, efficiency: 0 };
    }
    if (row.status === "present") dailyMap[row.date].present += 1;
    if (row.status === "late") dailyMap[row.date].late += 1;
    if (row.status === "absent") dailyMap[row.date].absent += 1;
    
    // Calculate daily efficiency
    const dayStats = rows.filter(r => r.date === row.date);
    const dayWeight = dayStats.reduce((acc, r) => {
      if (r.status === "present") return acc + 1.0;
      if (r.status === "late") return acc + 0.8;
      if (r.status === "half_day") return acc + 0.5;
      return acc;
    }, 0);
    dailyMap[row.date].efficiency = (dayWeight / dayStats.length) * 100;
  }

  // Location Breakdown
  const locationMap: Record<string, { id: string; name: string; present: number; late: number; efficiency: number }> = {};
  for (const row of rows) {
    const locId = row.location_id;
    if (!locId) continue;
    if (!locationMap[locId]) {
      locationMap[locId] = { id: locId, name: (row as any).locations?.name || "Unknown Hub", present: 0, late: 0, efficiency: 0 };
    }
    if (row.status === "present") locationMap[locId].present += 1;
    if (row.status === "late") locationMap[locId].late += 1;

    const locLogs = rows.filter(r => r.location_id === locId);
    const locWeight = locLogs.reduce((acc, r) => {
      if (r.status === "present") return acc + 1.0;
      if (r.status === "late") return acc + 0.8;
      if (r.status === "half_day") return acc + 0.5;
      return acc;
    }, 0);
    locationMap[locId].efficiency = (locWeight / locLogs.length) * 100;
  }

  const daily = Object.values(dailyMap).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const locations = Object.values(locationMap).sort((a, b) => b.efficiency - a.efficiency);

  return { 
    stats, 
    metrics: { efficiency, punctuality, health },
    daily, 
    locations 
  };
}

export async function getEmployeeAttendanceProfile(userId: string, month?: number, year?: number) {
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:read");
  if (session.user.role === "employee" && session.user.id !== userId) {
    throw new Error("Forbidden");
  }

  const history = await getAttendanceHistory({ userId });
  const summary = await getAttendanceSummary(month, year);
  return { history, summary };
}

export async function getFlaggedAttendance() {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:read");

  const { data, error } = await supabase
    .from("attendance_flags")
    .select(`
      *,
      user:user_id(id, full_name, role),
      log:attendance_log_id(date, check_in, check_out, status)
    `)
    .eq("resolved", false)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function resolveAttendanceFlag(flagId: string, resolution: "resolved" | "dismissed", note?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:update");

  const { data: flag, error: fetchError } = await supabase
    .from("attendance_flags")
    .select("*")
    .eq("id", flagId)
    .single();

  if (fetchError || !flag) throw new Error("Flag not found");

  const { data: updated, error } = await supabase
    .from("attendance_flags")
    .update({
      resolved: true,
      resolved_at: new Date().toISOString(),
      resolved_by: session.user.id,
      description: note ? (flag.description ? `${flag.description}\n\n[Resolution Note]: ${note}` : `[Resolution Note]: ${note}`) : flag.description
    })
    .eq("id", flagId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  // Audit Logging
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: `attendance_flag_${resolution}`,
    entity_type: "attendance_flag",
    entity_id: flagId,
    old_values: flag,
    new_values: updated,
  });

  return { success: true };
}

export async function resolveAttendanceFlagsBulk(flagIds: string[], resolution: "resolved" | "dismissed", note?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:update");

  if (!flagIds.length) throw new Error("No flags selected");

  const { data: flags, error: fetchError } = await supabase
    .from("attendance_flags")
    .select("*")
    .in("id", flagIds);

  if (fetchError) throw new Error(fetchError.message);

  const { error } = await supabase
    .from("attendance_flags")
    .update({
      resolved: true,
      resolved_at: new Date().toISOString(),
      resolved_by: session.user.id
    })
    .in("id", flagIds);

  if (error) throw new Error(error.message);

  // Bulk Audit Logging
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: `bulk_attendance_flag_${resolution}`,
    entity_type: "attendance_flag",
    entity_id: "bulk_operation",
    metadata: {
      flag_count: flagIds.length,
      flag_ids: flagIds,
      note
    }
  });

  return { success: true };
}

export async function getAttendanceById(id: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:read");

  const { data, error } = await supabase
    .from("attendance_logs")
    .select(`
      *,
      users (id, full_name, role, avatar_url),
      locations (id, name, address)
    `)
    .eq("id", id)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function approveAttendanceLog(attendanceLogId: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:approve");

  // 1. Get the log to find linked approval request
  const { data: log, error: logError } = await supabase
    .from("attendance_logs")
    .select("approval_request_id")
    .eq("id", attendanceLogId)
    .single();

  if (logError || !log) throw new Error("Log not found");

  // 2. If there's an approval request, process it via workflow engine
  if (log.approval_request_id) {
    return await processApproval(log.approval_request_id, "approve", "Approved via Quick Action");
  }

  // 3. Fallback: Manual update if no workflow exists
  const { error: updateError } = await supabase
    .from("attendance_logs")
    .update({ 
      verified: true, 
      status: "present" 
    })
    .eq("id", attendanceLogId);

  if (updateError) throw new Error(updateError.message);
  return { success: true };
}

export async function rejectAttendanceLog(attendanceLogId: string, reason: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "attendance:approve");

  // 1. Get the log
  const { data: log, error: logError } = await supabase
    .from("attendance_logs")
    .select("approval_request_id")
    .eq("id", attendanceLogId)
    .single();

  if (logError || !log) throw new Error("Log not found");

  // 2. Process via workflow
  if (log.approval_request_id) {
    return await processApproval(log.approval_request_id, "reject", reason);
  }

  // 3. Fallback
  const { error: updateError } = await supabase
    .from("attendance_logs")
    .update({ 
      verified: false, 
      status: "absent",
      notes: reason
    })
    .eq("id", attendanceLogId);

  if (updateError) throw new Error(updateError.message);
  return { success: true };
}

// ── INTERCONNECTION: Attendance Gate for Reports ──
// Used by reports module to check if user is checked in before allowing midday/EOD reports
export async function isUserCheckedInToday(): Promise<{ checkedIn: boolean; status: string | null; locationId: string | null }> {
  const supabase = createAdminClient();
  const session = await requireSession();
  const today = getTodayDateString();

  const { data } = await supabase
    .from("attendance_logs")
    .select("id, status, location_id, check_in")
    .eq("user_id", session.user.id)
    .eq("date", today)
    .maybeSingle();

  return {
    checkedIn: !!(data?.check_in),
    status: data?.status ?? null,
    locationId: data?.location_id ?? null,
  };
}

// ── INTERCONNECTION: Attendance-Aware User List for Task Assignment ──
// Returns users with their current-day attendance status for smart task assignment
export async function getUsersWithAttendanceStatus(locationId?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "tasks:create");

  const today = getTodayDateString();

  let userQuery = supabase
    .from("users")
    .select("id, full_name, role, location_id")
    .eq("is_active", true)
    .is("deleted_at", null);

  const scopedLocation = getScopedLocationId(session.user);
  if (scopedLocation) {
    userQuery = userQuery.eq("location_id", scopedLocation);
  } else if (locationId) {
    userQuery = userQuery.eq("location_id", locationId);
  }

  const { data: users, error: usersError } = await userQuery;
  if (usersError || !users) return [];

  // Fetch today's attendance for all these users in one query
  const userIds = users.map(u => u.id);
  const { data: attendanceLogs } = await supabase
    .from("attendance_logs")
    .select("user_id, status, check_in")
    .eq("date", today)
    .in("user_id", userIds);

  // Fetch active leave requests
  const { data: activeLeaves } = await supabase
    .from("leave_requests")
    .select("user_id, leave_type, start_date, end_date")
    .in("user_id", userIds)
    .eq("status", "approved")
    .lte("start_date", today)
    .gte("end_date", today);

  const attendanceMap = new Map((attendanceLogs ?? []).map(a => [a.user_id, a]));
  const leaveMap = new Map((activeLeaves ?? []).map(l => [l.user_id, l]));

  return users.map(user => {
    const attendance = attendanceMap.get(user.id);
    const leave = leaveMap.get(user.id);

    let presenceStatus: "present" | "late" | "absent" | "leave" | "unknown" = "unknown";
    if (leave) {
      presenceStatus = "leave";
    } else if (attendance?.check_in) {
      presenceStatus = (attendance.status === "late") ? "late" : "present";
    } else {
      presenceStatus = "absent";
    }

    return {
      ...user,
      presenceStatus,
      leaveType: leave?.leave_type ?? null,
    };
  });
}




