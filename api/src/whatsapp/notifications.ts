// ============================================
// WhatsApp Notification Triggers
// ============================================
// Each function checks opt-in status before sending.
// Returns true if sent, false if skipped.
// ============================================

import { sendTextMessage, sendInteractiveButtons } from "./client.js";
import { getUserForNotification } from "./helpers.js";
import { getSupabase } from "../lib/supabase.js";

// ============================================
// Local Helpers
// ============================================

/**
 * Formats a Date object to a human-readable time string (HH:MM AM/PM).
 */
function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Formats an ISO date string to a human-readable date (e.g. 20 May 2026).
 */
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// ============================================
// 1. Task Assigned Notification
// ============================================

/**
 * Notifies an assignee that a new task has been assigned to them.
 * Sends an interactive message with acknowledge / view / ask buttons.
 * @param taskId - The ID of the assigned task
 * @param assigneeId - The user ID of the assignee
 * @returns true if the message was sent, false if skipped or errored
 */
export async function notifyTaskAssigned(
  taskId: string,
  assigneeId: string
): Promise<boolean> {
  try {
    const supabase = getSupabase();

    // Fetch task details
    const { data: task, error: taskError } = await supabase
      .from("tasks")
      .select("title, priority, due_date, assigned_by, created_by")
      .eq("id", taskId)
      .single();

    if (taskError || !task) {
      console.error("[notifyTaskAssigned] Failed to fetch task:", taskError);
      return false;
    }

    // Determine assigner user id
    const assignerUserId = task.assigned_by || task.created_by;

    // Fetch assigner name
    const { data: assigner, error: assignerError } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", assignerUserId)
      .single();

    if (assignerError || !assigner) {
      console.error("[notifyTaskAssigned] Failed to fetch assigner:", assignerError);
      return false;
    }

    // Check assignee opt-in
    const user = await getUserForNotification(assigneeId);
    if (!user) return false;

    const dueDate = task.due_date ? formatDate(task.due_date) : "No deadline";
    const managerName = assigner.full_name;

    const body =
      `Hi ${user.full_name}! 📋 New task assigned to you.\n\n` +
      `*Task:* ${task.title}\n` +
      `*Priority:* ${task.priority}\n` +
      `*Assigned by:* ${managerName}\n` +
      `*Due:* ${dueDate}`;

    const buttons = [
      { id: "acknowledge_task_" + taskId, title: "✅ Acknowledge" },
      { id: "view_task_" + taskId, title: "📋 View Details" },
      { id: "ask_manager_" + taskId, title: "❓ Ask Manager" },
    ];

    await sendInteractiveButtons(user.whatsapp_number!, body, buttons);
    return true;
  } catch (error) {
    console.error("[notifyTaskAssigned] Error:", error);
    return false;
  }
}

// ============================================
// 2. Task Status Changed Notification
// ============================================

/**
 * Notifies the task creator/assigner that the task status has changed.
 * @param taskId - The ID of the updated task
 * @param updatedById - The user ID of whoever changed the status
 * @returns true if the message was sent, false if skipped or errored
 */
export async function notifyTaskStatusChanged(
  taskId: string,
  updatedById: string
): Promise<boolean> {
  try {
    const supabase = getSupabase();

    // Fetch task details
    const { data: task, error: taskError } = await supabase
      .from("tasks")
      .select("title, status, assigned_by, created_by")
      .eq("id", taskId)
      .single();

    if (taskError || !task) {
      console.error("[notifyTaskStatusChanged] Failed to fetch task:", taskError);
      return false;
    }

    // Fetch updater name
    const { data: updater, error: updaterError } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", updatedById)
      .single();

    if (updaterError || !updater) {
      console.error("[notifyTaskStatusChanged] Failed to fetch updater:", updaterError);
      return false;
    }

    // Notify the task creator/assigner, not the updater
    const creatorId = task.assigned_by || task.created_by;
    const user = await getUserForNotification(creatorId);
    if (!user) return false;

    const message =
      `🔄 Task Update\n\n` +
      `*${task.title}*\n` +
      `Status changed to: ${task.status}\n` +
      `Updated by: ${updater.full_name}`;

    await sendTextMessage(user.whatsapp_number!, message);
    return true;
  } catch (error) {
    console.error("[notifyTaskStatusChanged] Error:", error);
    return false;
  }
}

// ============================================
// 3. Leave Request Received Notification
// ============================================

/**
 * Notifies the approver that a new leave request has been submitted.
 * Sends interactive buttons for approve / reject / review later.
 * @param leaveId - The ID of the leave request
 * @param approverId - The user ID of the approver
 * @returns true if the message was sent, false if skipped or errored
 */
export async function notifyLeaveRequestReceived(
  leaveId: string,
  approverId: string
): Promise<boolean> {
  try {
    const supabase = getSupabase();

    // Fetch leave request details
    const { data: leave, error: leaveError } = await supabase
      .from("leave_requests")
      .select("user_id, leave_type, from_date, to_date, reason")
      .eq("id", leaveId)
      .single();

    if (leaveError || !leave) {
      console.error("[notifyLeaveRequestReceived] Failed to fetch leave:", leaveError);
      return false;
    }

    // Fetch employee name
    const { data: employee, error: empError } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", leave.user_id)
      .single();

    if (empError || !employee) {
      console.error("[notifyLeaveRequestReceived] Failed to fetch employee:", empError);
      return false;
    }

    // Check approver opt-in
    const user = await getUserForNotification(approverId);
    if (!user) return false;

    const body =
      `📩 New Leave Request\n\n` +
      `*From:* ${employee.full_name}\n` +
      `*Type:* ${leave.leave_type}\n` +
      `*Dates:* ${formatDate(leave.from_date)} to ${formatDate(leave.to_date)}\n` +
      `*Reason:* ${leave.reason}`;

    const buttons = [
      { id: "approve_leave_" + leaveId, title: "✅ Approve" },
      { id: "reject_leave_" + leaveId, title: "❌ Reject" },
      { id: "review_leave_" + leaveId, title: "👀 Review Later" },
    ];

    await sendInteractiveButtons(user.whatsapp_number!, body, buttons);
    return true;
  } catch (error) {
    console.error("[notifyLeaveRequestReceived] Error:", error);
    return false;
  }
}

// ============================================
// 4. Leave Decision Notification
// ============================================

/**
 * Notifies the employee about their leave approval or rejection.
 * @param leaveId - The ID of the leave request
 * @param decision - The decision: 'approved' or 'rejected'
 * @returns true if the message was sent, false if skipped or errored
 */
export async function notifyLeaveDecision(
  leaveId: string,
  decision: "approved" | "rejected"
): Promise<boolean> {
  try {
    const supabase = getSupabase();

    // Fetch leave request details
    const { data: leave, error: leaveError } = await supabase
      .from("leave_requests")
      .select("user_id, from_date, to_date, decided_by, rejection_reason")
      .eq("id", leaveId)
      .single();

    if (leaveError || !leave) {
      console.error("[notifyLeaveDecision] Failed to fetch leave:", leaveError);
      return false;
    }

    // Fetch decider name
    const { data: decider, error: deciderError } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", leave.decided_by)
      .single();

    if (deciderError || !decider) {
      console.error("[notifyLeaveDecision] Failed to fetch decider:", deciderError);
      return false;
    }

    // Check employee opt-in
    const user = await getUserForNotification(leave.user_id);
    if (!user) return false;

    let message: string;

    if (decision === "approved") {
      message =
        `✅ Leave Approved\n\n` +
        `Your leave from ${formatDate(leave.from_date)} to ${formatDate(leave.to_date)} ` +
        `has been approved by ${decider.full_name}.`;
    } else {
      const reason = leave.rejection_reason || "Not specified";
      message =
        `❌ Leave Rejected\n\n` +
        `Your leave request was rejected by ${decider.full_name}.\n` +
        `Reason: ${reason}`;
    }

    await sendTextMessage(user.whatsapp_number!, message);
    return true;
  } catch (error) {
    console.error("[notifyLeaveDecision] Error:", error);
    return false;
  }
}

// ============================================
// 5. Check-In Notification
// ============================================

/**
 * Notifies the user that their check-in has been recorded.
 * @param userId - The user ID
 * @param checkInTime - The check-in timestamp
 * @param locationName - The name of the check-in location
 * @param status - The attendance status (e.g. on-time, late)
 * @returns true if the message was sent, false if skipped or errored
 */
export async function notifyCheckIn(
  userId: string,
  checkInTime: Date,
  locationName: string,
  status: string
): Promise<boolean> {
  try {
    const user = await getUserForNotification(userId);
    if (!user) return false;

    const formattedTime = formatTime(checkInTime);

    const message =
      `✅ Check-in Recorded\n\n` +
      `📍 ${locationName}\n` +
      `🕐 ${formattedTime}\n` +
      `📊 Status: ${status}`;

    await sendTextMessage(user.whatsapp_number!, message);
    return true;
  } catch (error) {
    console.error("[notifyCheckIn] Error:", error);
    return false;
  }
}

// ============================================
// 6. Check-Out Notification
// ============================================

/**
 * Notifies the user that their check-out has been recorded.
 * @param userId - The user ID
 * @param checkOutTime - The check-out timestamp
 * @param hoursWorked - Total hours worked during the shift
 * @returns true if the message was sent, false if skipped or errored
 */
export async function notifyCheckOut(
  userId: string,
  checkOutTime: Date,
  hoursWorked: number
): Promise<boolean> {
  try {
    const user = await getUserForNotification(userId);
    if (!user) return false;

    const formattedTime = formatTime(checkOutTime);

    const message =
      `🏁 Check-out Recorded\n\n` +
      `🕐 Out: ${formattedTime}\n` +
      `⏱ Hours worked: ${hoursWorked.toFixed(1)} hrs\n\n` +
      `Have a great evening! 🌙`;

    await sendTextMessage(user.whatsapp_number!, message);
    return true;
  } catch (error) {
    console.error("[notifyCheckOut] Error:", error);
    return false;
  }
}

// ============================================
// 7. Missed Checkout Notification
// ============================================

/**
 * Notifies the user that they may have forgotten to check out.
 * Sends interactive buttons for immediate checkout or flagging.
 * @param userId - The user ID
 * @param lastCheckIn - The timestamp of the last check-in
 * @returns true if the message was sent, false if skipped or errored
 */
export async function notifyMissedCheckout(
  userId: string,
  lastCheckIn: Date
): Promise<boolean> {
  try {
    const user = await getUserForNotification(userId);
    if (!user) return false;

    const formattedTime = formatTime(lastCheckIn);

    const body =
      `⚠️ Missed Check-out\n\n` +
      `You checked in at ${formattedTime} but haven't checked out yet.\n\n` +
      `Did you forget?`;

    const buttons = [
      { id: "checkout_now", title: "🏁 Checkout Now" },
      { id: "already_checkout", title: "❓ I Did Checkout" },
    ];

    await sendInteractiveButtons(user.whatsapp_number!, body, buttons);
    return true;
  } catch (error) {
    console.error("[notifyMissedCheckout] Error:", error);
    return false;
  }
}

// ============================================
// 8. Next Approver Notification
// ============================================

/**
 * Notifies the next approver in a multi-step approval workflow.
 * Sends interactive buttons for approve / reject.
 * @param approvalId - The ID of the approval request
 * @param nextApproverId - The user ID of the next approver
 * @returns true if the message was sent, false if skipped or errored
 */
export async function notifyNextApprover(
  approvalId: string,
  nextApproverId: string
): Promise<boolean> {
  try {
    const supabase = getSupabase();

    // Fetch approval request details
    const { data: approval, error: approvalError } = await supabase
      .from("approval_requests")
      .select("workflow_type, requester_id, current_step, total_steps")
      .eq("id", approvalId)
      .single();

    if (approvalError || !approval) {
      console.error("[notifyNextApprover] Failed to fetch approval:", approvalError);
      return false;
    }

    // Fetch requester name
    const { data: requester, error: reqError } = await supabase
      .from("users")
      .select("full_name")
      .eq("id", approval.requester_id)
      .single();

    if (reqError || !requester) {
      console.error("[notifyNextApprover] Failed to fetch requester:", reqError);
      return false;
    }

    // Check approver opt-in
    const user = await getUserForNotification(nextApproverId);
    if (!user) return false;

    const body =
      `📋 Approval Required\n\n` +
      `*Type:* ${approval.workflow_type}\n` +
      `*From:* ${requester.full_name}\n` +
      `*Step:* ${approval.current_step}/${approval.total_steps}`;

    const buttons = [
      { id: "approve_approval_" + approvalId, title: "✅ Approve" },
      { id: "reject_approval_" + approvalId, title: "❌ Reject" },
    ];

    await sendInteractiveButtons(user.whatsapp_number!, body, buttons);
    return true;
  } catch (error) {
    console.error("[notifyNextApprover] Error:", error);
    return false;
  }
}

// ============================================
// 9. Daily Digest Notification
// ============================================

/**
 * Sends a daily morning digest to the user with pending tasks and attendance status.
 * @param userId - The user ID
 * @returns true if the message was sent, false if skipped or errored
 */
export async function sendDailyDigest(userId: string): Promise<boolean> {
  try {
    const user = await getUserForNotification(userId);
    if (!user) return false;

    const supabase = getSupabase();

    // Count pending tasks for this user
    const { count: pendingCount, error: countError } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("assigned_to", userId)
      .eq("status", "pending");

    if (countError) {
      console.error("[sendDailyDigest] Failed to count tasks:", countError);
      return false;
    }

    // Fetch top 3 high priority pending tasks
    const { data: highPriorityTasks, error: hpError } = await supabase
      .from("tasks")
      .select("title")
      .eq("assigned_to", userId)
      .eq("priority", "high")
      .eq("status", "pending")
      .limit(3);

    if (hpError) {
      console.error("[sendDailyDigest] Failed to fetch high priority tasks:", hpError);
      return false;
    }

    // Check today's attendance
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];

    const { data: attendance, error: attError } = await supabase
      .from("attendance_logs")
      .select("id")
      .eq("user_id", userId)
      .gte("check_in", todayStr + "T00:00:00")
      .lte("check_in", todayStr + "T23:59:59")
      .limit(1);

    if (attError) {
      console.error("[sendDailyDigest] Failed to check attendance:", attError);
      return false;
    }

    // Build task list
    const taskList =
      highPriorityTasks && highPriorityTasks.length > 0
        ? highPriorityTasks.map((t) => `• ${t.title}`).join("\n")
        : "• None";

    const attendanceStatus =
      attendance && attendance.length > 0 ? "Checked In ✅" : "Not Yet ⏳";

    const message =
      `☀️ Good Morning, ${user.full_name}!\n\n` +
      `📋 Pending Tasks: ${pendingCount ?? 0}\n` +
      `🔴 High Priority:\n${taskList}\n\n` +
      `📍 Attendance: ${attendanceStatus}\n\n` +
      `Reply HELP to see all commands.`;

    await sendTextMessage(user.whatsapp_number!, message);
    return true;
  } catch (error) {
    console.error("[sendDailyDigest] Error:", error);
    return false;
  }
}

// ============================================
// 10. Weekly Manager Report Notification
// ============================================

/**
 * Sends a weekly summary report to a manager for their location.
 * Includes team size, attendance %, task completion, and pending approvals.
 * @param managerId - The manager's user ID
 * @param locationId - The location ID to report on
 * @returns true if the message was sent, false if skipped or errored
 */
export async function sendWeeklyManagerReport(
  managerId: string,
  locationId: string
): Promise<boolean> {
  try {
    const user = await getUserForNotification(managerId);
    if (!user) return false;

    const supabase = getSupabase();

    // Fetch location name
    const { data: location, error: locError } = await supabase
      .from("locations")
      .select("name")
      .eq("id", locationId)
      .single();

    if (locError || !location) {
      console.error("[sendWeeklyManagerReport] Failed to fetch location:", locError);
      return false;
    }

    // Count total active employees at location
    const { count: totalEmployees, error: empError } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true)
      .eq("location_id", locationId);

    if (empError) {
      console.error("[sendWeeklyManagerReport] Failed to count employees:", empError);
      return false;
    }

    const empCount = totalEmployees ?? 0;

    // Calculate date range for last 7 days
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const weekAgoStr = weekAgo.toISOString().split("T")[0];
    const todayStr = now.toISOString().split("T")[0];

    // Calculate attendance % for last 7 days
    const { data: attendanceLogs, error: attError } = await supabase
      .from("attendance_logs")
      .select("user_id, check_in")
      .gte("check_in", weekAgoStr + "T00:00:00")
      .lte("check_in", todayStr + "T23:59:59");

    if (attError) {
      console.error("[sendWeeklyManagerReport] Failed to fetch attendance:", attError);
      return false;
    }

    // Count distinct user-day combinations for employees at this location
    const uniqueAttendanceDays = new Set<string>();
    if (attendanceLogs) {
      // We need to filter by location employees — fetch employee IDs
      const { data: locationEmployees, error: leError } = await supabase
        .from("users")
        .select("id")
        .eq("is_active", true)
        .eq("location_id", locationId);

      if (leError) {
        console.error("[sendWeeklyManagerReport] Failed to fetch location employees:", leError);
        return false;
      }

      const employeeIds = new Set((locationEmployees || []).map((e) => e.id));

      for (const log of attendanceLogs) {
        if (employeeIds.has(log.user_id)) {
          const day = new Date(log.check_in).toISOString().split("T")[0];
          uniqueAttendanceDays.add(`${log.user_id}_${day}`);
        }
      }
    }

    const attendancePercent =
      empCount > 0
        ? Math.round((uniqueAttendanceDays.size / (empCount * 7)) * 100)
        : 0;

    // Count tasks completed vs total in last 7 days at this location
    const { count: totalTasks, error: totalTasksError } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("location_id", locationId)
      .gte("created_at", weekAgoStr + "T00:00:00")
      .lte("created_at", todayStr + "T23:59:59");

    if (totalTasksError) {
      console.error("[sendWeeklyManagerReport] Failed to count total tasks:", totalTasksError);
      return false;
    }

    const { count: completedTasks, error: completedError } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("location_id", locationId)
      .eq("status", "completed")
      .gte("created_at", weekAgoStr + "T00:00:00")
      .lte("created_at", todayStr + "T23:59:59");

    if (completedError) {
      console.error("[sendWeeklyManagerReport] Failed to count completed tasks:", completedError);
      return false;
    }

    // Count pending approval requests
    const { count: pendingApprovals, error: approvalError } = await supabase
      .from("approval_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");

    if (approvalError) {
      console.error("[sendWeeklyManagerReport] Failed to count approvals:", approvalError);
      return false;
    }

    // Format date range string
    const dateRange = `${formatDate(weekAgoStr)} — ${formatDate(todayStr)}`;

    const message =
      `📊 Weekly Report — ${location.name}\n\n` +
      `👥 Team: ${empCount} employees\n` +
      `✅ Attendance: ${attendancePercent}%\n` +
      `📋 Tasks: ${completedTasks ?? 0}/${totalTasks ?? 0} completed\n` +
      `⏳ Pending Approvals: ${pendingApprovals ?? 0}\n\n` +
      `${dateRange}`;

    await sendTextMessage(user.whatsapp_number!, message);
    return true;
  } catch (error) {
    console.error("[sendWeeklyManagerReport] Error:", error);
    return false;
  }
}
