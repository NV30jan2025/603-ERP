
import { createAdminClient } from "@/lib/supabase/admin";
import { getSession } from "@/lib/auth/session";
import { isRoleHigherOrEqual } from "@/lib/auth/permission-engine";

export async function getApprovalRequests(status?: string) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  const supabase = createAdminClient();
  const userRole = session.user.role;

  let query = supabase
    .from("approval_requests")
    .select(`
      *,
      user:users!approval_requests_requester_id_fkey(id, full_name, email),
      steps:approval_steps(*)
    `)
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  // Scoping: employees can only see their own requests
  if (userRole === "employee") {
    query = query.eq("requester_id", session.user.id);
  }

  const { data, error } = await query;

  if (error) throw new Error(error.message);
  return data || [];
}

export async function getPendingApprovals() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  const supabase = createAdminClient();
  const userRole = session.user.role;

  // 1. Get all pending/in_review requests with their steps
  const { data, error } = await supabase
    .from("approval_requests")
    .select(`
      *,
      user:users!approval_requests_requester_id_fkey(id, full_name, email),
      steps:approval_steps(*)
    `)
    .in("status", ["pending", "in_review"])
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);

  // 2. Filter client-side based on the current step's required role
  // This is where Superiority comes in: If a manager is viewing, they see steps for HR too.
  const filtered = (data || []).filter(request => {
    const currentStep = request.steps.find((s: any) => s.step_number === request.current_step);
    if (!currentStep) return false;
    
    const requiredRole = currentStep.approver_role;
    return userRole === requiredRole || isRoleHigherOrEqual(userRole, requiredRole);
  });

  return filtered;
}

export async function processApproval(requestId: string, action: "approve" | "reject", comment?: string) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  const supabase = createAdminClient();

  // 1. Get request with current step
  const { data: request, error: reqError } = await supabase
    .from("approval_requests")
    .select("*, steps:approval_steps(*)")
    .eq("id", requestId)
    .single();

  if (reqError || !request) throw new Error("Request not found");
  if (request.status !== "pending" && request.status !== "in_review") {
    throw new Error(`Request is already ${request.status}`);
  }

  // 2. Find current step
  const currentStep = request.steps.find((s: any) => s.step_number === request.current_step);
  if (!currentStep) throw new Error("Current step not found");

  // 3. Validate permission (Superiority Rule)
  const userRole = session.user.role;
  const requiredRole = currentStep.approver_role;
  
  // Managers+ can approve HR steps, but HR cannot approve Manager steps
  const isAuthorized = userRole === requiredRole || isRoleHigherOrEqual(userRole, requiredRole);
  
  if (!isAuthorized) {
    throw new Error(`Unauthorized: Role '${userRole}' cannot approve for '${requiredRole}'`);
  }

  // 4. Update current step
  const stepStatus = action === "approve" ? "approved" : "rejected";
  await supabase
    .from("approval_steps")
    .update({ 
      status: stepStatus,
      action_at: new Date().toISOString(),
      approver_id: session.user.id,
      comments: comment
    })
    .eq("id", currentStep.id);

  // 5. Determine next state
  let nextStatus = request.status;
  let nextStep = request.current_step;
  const isAdminApprover = ["hr", "manager", "director", "main_admin"].includes(session.user.role);

  if (action === "reject") {
    nextStatus = "rejected";
  } else if (request.current_step >= request.total_steps || (request.workflow_type === "leave_approval" && isAdminApprover)) {
    // Leave requests are finalized if any admin approves (per user request: "no need for other to approve it")
    nextStatus = "approved";
    nextStep = request.total_steps; // Mark all steps as complete
  } else {
    nextStatus = "in_review";
    nextStep = request.current_step + 1;
  }

  // 6. Update request status
  await supabase
    .from("approval_requests")
    .update({ 
      status: nextStatus,
      current_step: nextStep,
      updated_at: new Date().toISOString(),
      ...(nextStatus === "approved" ? { final_approver_id: session.user.id, final_approved_at: new Date().toISOString() } : {})
    })
    .eq("id", requestId);

  // 7. Sync back to entity (e.g., Leave Request)
  const tableMap: Record<string, string> = {
    leave_request: "leave_requests",
    payment_verification: "client_payments",
    employee_update: "employee_profiles",
    attendance_log: "attendance_logs"
  };

  const tableName = tableMap[request.entity_type];
  if (tableName) {
    let entityUpdate: any = { status: nextStatus };
    
    // Special logic for leave requests to track who did what and intermediate statuses
    if (request.entity_type === "leave_request") {
      const { data: leave } = await supabase
        .from("leave_requests")
        .select("*")
        .eq("id", request.entity_id)
        .single();

      if (leave) {
        // Intermediate status if not final
        if (nextStatus === "in_review" && request.current_step === 1 && action === "approve") {
          entityUpdate.status = "hr_approved";
        }

        // Track reviewer info based on the step role being fulfilled
        if (requiredRole === "hr") {
          entityUpdate.hr_reviewed_by = session.user.id;
          entityUpdate.hr_reviewed_at = new Date().toISOString();
        } else if (requiredRole === "manager") {
          entityUpdate.manager_reviewed_by = session.user.id;
          entityUpdate.manager_reviewed_at = new Date().toISOString();
        }

        if (action === "reject" && comment) {
          entityUpdate.rejection_reason = comment;
        }
      }
    }

    // Only update entity table if it's a final state or a specific leave request transition
    if (nextStatus === "approved" || nextStatus === "rejected" || request.entity_type === "leave_request") {
      if (request.entity_type === "attendance_log" && nextStatus === "approved") {
        entityUpdate.verified = true;
        entityUpdate.status = request.metadata?.requested_status || "present";
      }
      
      await supabase
        .from(tableName)
        .update(entityUpdate)
        .eq("id", request.entity_id);
    }
  }

    // 8. Log the activity
  await supabase
    .from("approval_logs")
    .insert({
      approval_request_id: requestId,
      step_id: currentStep.id,
      user_id: session.user.id,
      action: action === "approve" ? "approved" : "rejected",
      comments: comment
    });

  // ── INTERCONNECTION: Leave Approval → Attendance Auto-Fill ──
  // When a leave is finally approved, pre-fill attendance_logs with 'leave' status
  if (request.entity_type === "leave_request" && nextStatus === "approved") {
    try {
      const { data: leaveReq } = await supabase
        .from("leave_requests")
        .select("user_id, start_date, end_date")
        .eq("id", request.entity_id)
        .single();

      if (leaveReq) {
        const start = new Date(leaveReq.start_date);
        const end = new Date(leaveReq.end_date);
        const leaveDays: any[] = [];

        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
          const dateStr = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
          leaveDays.push({
            user_id: leaveReq.user_id,
            date: dateStr,
            status: "leave",
            notes: `Auto-generated: Approved leave (${request.title})`,
            is_manual: true,
            verified: true,
          });
        }

        if (leaveDays.length > 0) {
          // Upsert: if an attendance record already exists for a date, update it to 'leave'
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
      }
    } catch (leaveAttErr) {
      console.warn("Failed to sync leave→attendance:", leaveAttErr);
    }
  }

  return { success: true, status: nextStatus };
}
