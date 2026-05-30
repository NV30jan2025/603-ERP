

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

import { requirePermission, getScopedLocationId } from "@/lib/auth/authorization";
import { getSession } from "@/lib/auth/session";
import { isFeatureEnabled } from "@/app/actions/system";

/**
 * Fetch employee profiles (Scoped)
 */
export async function getEmployeeProfiles() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "employee_profiles:read");
  
  const supabase = await createClient();
  let query = supabase
    .from("employee_profiles")
    .select(`
      *,
      user:users!user_id!inner(full_name, email, avatar_url, location_id),
      manager:users!employee_profiles_reporting_manager_id_fkey(full_name)
    `)
    .order("created_at", { ascending: false });

  const locationId = getScopedLocationId(session.user);
  if (locationId) {
    query = query.eq("user.location_id", locationId);
  }

  const { data: profiles, error } = await query;
  if (error) throw error;
  if (!profiles || profiles.length === 0) return [];

  // Fetch employees details to get department names (from employees table)
  const userIds = profiles.map(p => p.user_id);
  const { data: employeesData } = await supabase
    .from("employees")
    .select("user_id, department")
    .in("user_id", userIds);

  const employeeMap = new Map(employeesData?.map(e => [e.user_id, e]) || []);

  return profiles.map(p => {
    const emp = employeeMap.get(p.user_id);
    return {
      ...p,
      department: emp?.department ? { name: emp.department } : null
    };
  });
}

/**
 * Update employee profile
 */
export async function updateEmployeeProfile(userId: string, profileData: any) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "employee_profiles:update");

  const supabase = await createClient();
  const { error } = await supabase
    .from("employee_profiles")
    .update({
      ...profileData,
      updated_at: new Date().toISOString()
    })
    .eq("user_id", userId);

  if (error) throw error;


  return { success: true };
}

/**
 * Submit Leave Request
 */
export async function submitLeaveRequest(leaveData: {
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  userId?: string; // Optional: specify user ID if submitting for someone else
}) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  const targetUserId = leaveData.userId || session.user.id;
  const isAdmin = ["hr", "manager", "director", "main_admin"].includes(session.user.role);

  // Check global toggle
  const isEnabled = await isFeatureEnabled("feature_leaves");
  if (!isEnabled) {
    throw new Error("Leave management is currently disabled by administrator.");
  }
  
  const supabase = await createClient();

  const isAutoApproved = isAdmin;
  const finalStatus = isAutoApproved ? "approved" : "pending";
  
  // 1. Create approval request
  const { data: approval, error: approvalError } = await supabase
    .from("approval_requests")
    .insert({
      workflow_type: "leave_approval",
      entity_type: "leave_request",
      entity_id: "00000000-0000-0000-0000-000000000000", // Temporary
      requester_id: targetUserId,
      title: `Leave Request: ${session.user.name}`,
      description: `${leaveData.leave_type} leave from ${leaveData.start_date} to ${leaveData.end_date}`,
      status: finalStatus,
      current_step: isAutoApproved ? 2 : 1,
      total_steps: 2,
      ...(isAutoApproved ? { 
        final_approver_id: session.user.id, 
        final_approved_at: new Date().toISOString() 
      } : {})
    })
    .select()
    .single();

  if (approvalError) throw approvalError;

  // 2. Create approval steps
  await supabase.from("approval_steps").insert([
    {
      approval_request_id: approval.id,
      step_number: 1,
      approver_role: "hr",
      status: isAutoApproved ? "approved" : "pending",
      ...(isAutoApproved ? { approver_id: session.user.id, action_at: new Date().toISOString() } : {})
    },
    {
      approval_request_id: approval.id,
      step_number: 2,
      approver_role: "manager",
      status: isAutoApproved ? "approved" : "pending",
      ...(isAutoApproved ? { approver_id: session.user.id, action_at: new Date().toISOString() } : {})
    }
  ]);

  // 3. Create leave request
  const { data: leave, error: leaveError } = await supabase
    .from("leave_requests")
    .insert({
      user_id: targetUserId,
      leave_type: leaveData.leave_type,
      start_date: leaveData.start_date,
      end_date: leaveData.end_date,
      total_days: leaveData.total_days,
      reason: leaveData.reason,
      approval_request_id: approval.id,
      status: finalStatus,
      ...(isAutoApproved ? {
        hr_reviewed_by: session.user.id,
        hr_reviewed_at: new Date().toISOString(),
        manager_reviewed_by: session.user.id,
        manager_reviewed_at: new Date().toISOString()
      } : {})
    })
    .select()
    .single();

  if (leaveError) throw leaveError;

  // 4. Update approval entity_id
  await supabase
    .from("approval_requests")
    .update({ entity_id: leave.id })
    .eq("id", approval.id);

  // 5. Auto-fill Attendance Logs if approved
  if (isAutoApproved) {
    try {
      const start = new Date(leaveData.start_date);
      const end = new Date(leaveData.end_date);
      const leaveDays: any[] = [];

      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const dateStr = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
        leaveDays.push({
          user_id: targetUserId,
          date: dateStr,
          status: "leave",
          notes: `Auto-generated: Admin-submitted leave (${leaveData.reason})`,
          is_manual: true,
          verified: true,
        });
      }

      if (leaveDays.length > 0) {
        for (const day of leaveDays) {
          const { data: existing } = await supabase
            .from("attendance_logs")
            .select("id")
            .eq("user_id", day.user_id)
            .eq("date", day.date)
            .maybeSingle();

          if (existing) {
            await supabase
              .from("attendance_logs")
              .update({ status: "leave", notes: day.notes, verified: true })
              .eq("id", existing.id);
          } else {
            await supabase.from("attendance_logs").insert(day);
          }
        }
      }
    } catch (attErr) {
      console.warn("Failed to sync attendance for auto-approved leave:", attErr);
    }
  }

  return { success: true, id: leave.id };
}

/**
 * Get Leave Requests
 */
export async function getLeaves() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "leaves:read");
  
  const supabase = await createClient();
  let query = supabase
    .from("leave_requests")
    .select(`
      *,
      user:users!leave_requests_user_id_fkey!inner(full_name, email, role, location_id),
      hr_reviewer:users!leave_requests_hr_reviewed_by_fkey(full_name),
      manager_reviewer:users!leave_requests_manager_reviewed_by_fkey(full_name)
    `)
    .order("created_at", { ascending: false });

  // Self-scoping for employees
  if (session.user.role === "employee") {
    query = query.eq("user_id", session.user.id);
  } else {
    // Location scoping for staff
    const locationId = getScopedLocationId(session.user);
    if (locationId) {
      query = query.eq("user.location_id", locationId);
    }
  }

  const { data, error } = await query;
  if (error) throw error;
  
  // Map full_name to name for frontend compatibility
  return (data || []).map((item: any) => ({
    ...item,
    user: item.user ? { ...item.user, name: item.user.full_name || item.user.name } : null
  }));
}

/**
 * Get Leave Request by ID
 */
export async function getLeaveById(id: string) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leave_requests")
    .select(`
      *,
      user:users!leave_requests_user_id_fkey(full_name, email, role, avatar_url),
      hr_reviewer:users!leave_requests_hr_reviewed_by_fkey(full_name),
      manager_reviewer:users!leave_requests_manager_reviewed_by_fkey(full_name)
    `)
    .eq("id", id)
    .single();

  if (error) throw error;
  return {
    ...data,
    user: data.user ? { ...data.user, name: data.user.full_name || data.user.name } : null
  };
}

/**
 * Approve/Reject Leave
 */
export async function reviewLeaveRequest(leaveId: string, status: string, reason?: string) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "leaves:approve");

  const supabase = await createClient();
  
  // 1. Get current leave data
  const { data: leave, error: fetchError } = await supabase
    .from("leave_requests")
    .select("*")
    .eq("id", leaveId)
    .single();

  if (fetchError || !leave) throw new Error("Leave request not found");
  if (leave.status === status) return { success: true }; // No change

  const updateData: any = {
    status,
    updated_at: new Date().toISOString()
  };

  if (session.user.role === "hr") {
    updateData.hr_reviewed_by = session.user.id;
    updateData.hr_reviewed_at = new Date().toISOString();
  } else {
    updateData.manager_reviewed_by = session.user.id;
    updateData.manager_reviewed_at = new Date().toISOString();
  }

  if (reason) updateData.rejection_reason = reason;

  // 2. Update leave request
  const { error } = await supabase
    .from("leave_requests")
    .update(updateData)
    .eq("id", leaveId);

  if (error) throw error;

  // 3. Auto-fill attendance if approved
  if (status === "approved") {
    await syncLeaveToAttendance(leave);
  }

  return { success: true };
}

/**
 * Helper to sync leave to attendance logs
 */
async function syncLeaveToAttendance(leave: any) {
  const supabase = await createClient();
  const start = new Date(leave.start_date);
  const end = new Date(leave.end_date);
  
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const { data: existing } = await supabase
      .from("attendance_logs")
      .select("id")
      .eq("user_id", leave.user_id)
      .eq("date", dateStr)
      .maybeSingle();

    const dayData = {
      user_id: leave.user_id,
      date: dateStr,
      status: "leave",
      notes: `Auto-generated: Approved leave (${leave.reason})`,
      is_manual: true,
      verified: true,
    };

    if (existing) {
      await supabase.from("attendance_logs").update(dayData).eq("id", existing.id);
    } else {
      await supabase.from("attendance_logs").insert(dayData);
    }
  }
}

/**
 * Get Leave Balances for current user
 */
export async function getLeaveBalances() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  const supabase = await createClient();
  const currentYear = new Date().getFullYear().toString();

  const { data, error } = await supabase
    .from("leave_balances")
    .select("*")
    .eq("user_id", session.user.id)
    .eq("fiscal_year", currentYear);

  if (error) throw error;
  return data;
}

/**
 * Fetch all departments
 */
export async function getDepartments() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("departments")
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) throw error;
  return data;
}
