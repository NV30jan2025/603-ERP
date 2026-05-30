// ============================================
// WhatsApp Command Parser
// ============================================
// Handles text commands and button reply actions.
// Routes multi-step flows to the flow handler.
// ============================================

import { getSupabase } from "../lib/supabase.js";
import { sendTextMessage, sendInteractiveButtons, sendListMessage } from "./client.js";
import { notifyCheckIn, notifyCheckOut } from "./notifications.js";
import { continueFlow } from "./flows.js";
import { handleAIQuery } from "./ai-agent.js";

/** User object from database lookup */
interface WaUser {
  id: string;
  full_name: string;
  email: string;
  role: string;
  whatsapp_number: string;
  whatsapp_opted_in: boolean;
  location_id: string | null;
}

/**
 * Main command dispatcher for WhatsApp messages.
 * Handles button replies, text commands, and routes to active flows.
 */
export async function parseAndExecute(
  from: string,
  user: WaUser,
  messageText: string,
  buttonReplyId?: string
): Promise<void> {
  const supabase = getSupabase();

  // ── Handle button replies first ──
  if (buttonReplyId) {
    await handleButtonReply(from, user, buttonReplyId);
    return;
  }

  // ── Normalize text command ──
  const cmd = (messageText || "").trim().toUpperCase();

  switch (true) {
    case cmd === "ATTEND" || cmd === "CHECK IN" || cmd === "CHECKIN":
      await handleCheckIn(from, user);
      break;

    case cmd === "CHECKOUT" || cmd === "CHECK OUT":
      await handleCheckOut(from, user);
      break;

    case cmd === "STATUS":
      await handleStatus(from, user);
      break;

    case cmd === "TASKS":
      await handleTasks(from, user);
      break;

    case cmd === "REPORT":
      await startReportFlow(from, user);
      break;

    case cmd === "LEAVE":
      await startLeaveFlow(from, user);
      break;

    case cmd.startsWith("ASK"):
      {
        const query = messageText.trim().substring(3).trim();
        await handleAIMessage(from, user, query);
      }
      break;

    case cmd === "HELP":
      await handleHelp(from, user);
      break;

    default:
      // Check for active flow
      await handleDefaultOrFlow(from, user, messageText);
      break;
  }
}

// ── Button Reply Handler ──

async function handleButtonReply(from: string, user: WaUser, replyId: string): Promise<void> {
  const supabase = getSupabase();

  if (replyId.startsWith("acknowledge_task_")) {
    const taskId = replyId.replace("acknowledge_task_", "");
    await supabase.from("tasks").update({ status: "in_progress" }).eq("id", taskId);
    await sendTextMessage(from, "✅ Task acknowledged! It's now marked as in progress.", user.id);
  } else if (replyId.startsWith("approve_leave_")) {
    const leaveId = replyId.replace("approve_leave_", "");
    await supabase.from("leave_requests").update({ status: "approved", decided_by: user.id }).eq("id", leaveId);
    await sendTextMessage(from, "✅ Leave request approved!", user.id);
    // Notify the employee
    const { data: leave } = await supabase.from("leave_requests").select("user_id").eq("id", leaveId).single();
    if (leave) {
      const { notifyLeaveDecision } = await import("./notifications.js");
      await notifyLeaveDecision(leaveId, "approved");
    }
  } else if (replyId.startsWith("reject_leave_")) {
    const leaveId = replyId.replace("reject_leave_", "");
    // Start a rejection reason flow
    await supabase.from("whatsapp_sessions").upsert({
      whatsapp_number: from,
      user_id: user.id,
      current_flow: "REJECT_LEAVE",
      flow_step: 1,
      flow_data: { leave_id: leaveId },
      last_active: new Date().toISOString(),
    }, { onConflict: "whatsapp_number" });
    await sendTextMessage(from, "Please provide a reason for rejecting this leave request: 📝", user.id);
  } else if (replyId === "checkout_now") {
    await handleCheckOut(from, user);
  } else if (replyId.startsWith("approve_approval_")) {
    const approvalId = replyId.replace("approve_approval_", "");
    await supabase.from("approval_requests").update({ status: "approved" }).eq("id", approvalId);
    await sendTextMessage(from, "✅ Approval granted!", user.id);
  } else if (replyId.startsWith("reject_approval_")) {
    const approvalId = replyId.replace("reject_approval_", "");
    await supabase.from("approval_requests").update({ status: "rejected" }).eq("id", approvalId);
    await sendTextMessage(from, "❌ Approval rejected.", user.id);
  } else {
    await sendTextMessage(from, "👋 Action noted. Reply HELP to see available commands.", user.id);
  }
}

// ── Command Handlers ──

async function handleCheckIn(from: string, user: WaUser): Promise<void> {
  const supabase = getSupabase();
  const today = new Date().toISOString().split("T")[0];

  // Check if already checked in today
  const { data: existing } = await supabase
    .from("attendance_logs")
    .select("id, check_in")
    .eq("user_id", user.id)
    .gte("check_in", today + "T00:00:00")
    .lt("check_in", today + "T23:59:59")
    .limit(1)
    .single();

  if (existing) {
    const checkInTime = new Date(existing.check_in).toLocaleTimeString("en-IN", {
      hour: "2-digit", minute: "2-digit", hour12: true,
    });
    await sendTextMessage(from, `You already checked in today at ${checkInTime} ✅`, user.id);
    return;
  }

  // Determine status based on 9:30 AM threshold
  const now = new Date();
  const threshold = new Date();
  threshold.setHours(9, 30, 0, 0);
  const status = now <= threshold ? "Present" : "Late";

  // Get location name
  let locationName = "Office";
  if (user.location_id) {
    const { data: loc } = await supabase
      .from("locations")
      .select("name")
      .eq("id", user.location_id)
      .single();
    if (loc) locationName = loc.name;
  }

  // Insert attendance log
  await supabase.from("attendance_logs").insert({
    user_id: user.id,
    location_id: user.location_id,
    check_in: now.toISOString(),
    status,
  });

  await notifyCheckIn(user.id, now, locationName, status);
}

async function handleCheckOut(from: string, user: WaUser): Promise<void> {
  const supabase = getSupabase();
  const today = new Date().toISOString().split("T")[0];

  // Find today's open attendance log
  const { data: log } = await supabase
    .from("attendance_logs")
    .select("id, check_in")
    .eq("user_id", user.id)
    .gte("check_in", today + "T00:00:00")
    .is("check_out", null)
    .limit(1)
    .single();

  if (!log) {
    await sendTextMessage(from, "❌ No check-in found for today. Check in first with ATTEND.", user.id);
    return;
  }

  const now = new Date();
  const checkIn = new Date(log.check_in);
  const hoursWorked = (now.getTime() - checkIn.getTime()) / 3_600_000;

  await supabase
    .from("attendance_logs")
    .update({ check_out: now.toISOString() })
    .eq("id", log.id);

  await notifyCheckOut(user.id, now, hoursWorked);
}

async function handleStatus(from: string, user: WaUser): Promise<void> {
  const supabase = getSupabase();
  const today = new Date().toISOString().split("T")[0];

  // Today's attendance
  const { data: attendance } = await supabase
    .from("attendance_logs")
    .select("check_in, check_out, status")
    .eq("user_id", user.id)
    .gte("check_in", today + "T00:00:00")
    .limit(1)
    .single();

  let attendanceText = "📍 Not checked in today";
  if (attendance) {
    const inTime = new Date(attendance.check_in).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
    const outTime = attendance.check_out
      ? new Date(attendance.check_out).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })
      : "Still working";
    attendanceText = `📍 In: ${inTime} | Out: ${outTime} | ${attendance.status}`;
  }

  // Pending tasks count
  const { count: pendingTasks } = await supabase
    .from("tasks")
    .select("id", { count: "exact", head: true })
    .eq("assigned_to", user.id)
    .in("status", ["pending", "in_progress"]);

  // Pending leave requests
  const { count: pendingLeaves } = await supabase
    .from("leave_requests")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("status", "pending");

  const statusMsg = `📊 Your Status — ${today}\n\n${attendanceText}\n📋 Pending Tasks: ${pendingTasks || 0}\n📝 Pending Leave Requests: ${pendingLeaves || 0}\n\nReply TASKS to see your task list.`;

  await sendTextMessage(from, statusMsg, user.id);
}

async function handleTasks(from: string, user: WaUser): Promise<void> {
  const supabase = getSupabase();

  const { data: tasks } = await supabase
    .from("tasks")
    .select("id, title, priority, status, due_date")
    .eq("assigned_to", user.id)
    .in("status", ["pending", "in_progress"])
    .order("priority", { ascending: true })
    .limit(5);

  if (!tasks || tasks.length === 0) {
    await sendTextMessage(from, "✅ No pending tasks! You're all caught up. 🎉", user.id);
    return;
  }

  const rows = tasks.map((t) => ({
    id: `view_task_${t.id}`,
    title: t.title.slice(0, 24),
    description: `${t.priority} priority | ${t.status}`,
  }));

  await sendListMessage(
    from,
    "📋 Your Tasks",
    `You have ${tasks.length} pending task(s). Select one to view details.`,
    "View Tasks",
    [{ title: "Pending Tasks", rows }],
    user.id
  );
}

async function startReportFlow(from: string, user: WaUser): Promise<void> {
  const supabase = getSupabase();

  await supabase.from("whatsapp_sessions").upsert({
    whatsapp_number: from,
    user_id: user.id,
    current_flow: "REPORT_FLOW",
    flow_step: 1,
    flow_data: {},
    last_active: new Date().toISOString(),
  }, { onConflict: "whatsapp_number" });

  await sendTextMessage(from, "What did you work on today? 📝", user.id);
}

async function startLeaveFlow(from: string, user: WaUser): Promise<void> {
  const supabase = getSupabase();

  await supabase.from("whatsapp_sessions").upsert({
    whatsapp_number: from,
    user_id: user.id,
    current_flow: "LEAVE_FLOW",
    flow_step: 1,
    flow_data: {},
    last_active: new Date().toISOString(),
  }, { onConflict: "whatsapp_number" });

  await sendListMessage(
    from,
    "📋 Leave Request",
    "Select your leave type:",
    "Choose Type",
    [{
      title: "Leave Types",
      rows: [
        { id: "leave_type_sick", title: "🤒 Sick Leave" },
        { id: "leave_type_casual", title: "🏖 Casual Leave" },
        { id: "leave_type_emergency", title: "🚨 Emergency Leave" },
        { id: "leave_type_wfh", title: "🏠 Work From Home" },
      ],
    }],
    user.id
  );
}

async function handleHelp(from: string, user: WaUser): Promise<void> {
  const helpText = `🤖 *603 ERP Bot Commands*\n\n` +
    `📌 *ATTEND* — Check in for today\n` +
    `📌 *CHECKOUT* — Check out\n` +
    `📌 *STATUS* — View your daily summary\n` +
    `📌 *TASKS* — See your pending tasks\n` +
    `📌 *REPORT* — Submit daily work report\n` +
    `📌 *LEAVE* — Apply for leave\n` +
    `📌 *ASK [question]* — Ask the AI assistant a question\n` +
    `📌 *HELP* — Show this menu\n\n` +
    `You can also use buttons on messages I send you! 👆`;

  await sendTextMessage(from, helpText, user.id);
}

async function handleAIMessage(from: string, user: WaUser, query: string): Promise<void> {
  if (!query) {
    await sendTextMessage(from, "🤖 Please type ASK followed by your question (e.g., *ASK what is the office timing?*).", user.id);
    return;
  }
  const reply = await handleAIQuery(user, query);
  await sendTextMessage(from, reply, user.id, "ai_response");
}

async function handleDefaultOrFlow(from: string, user: WaUser, messageText: string): Promise<void> {
  const supabase = getSupabase();

  // Check for active flow session
  const { data: session } = await supabase
    .from("whatsapp_sessions")
    .select("*")
    .eq("whatsapp_number", from)
    .single();

  if (session && session.current_flow) {
    await continueFlow(user, session, messageText);
    return;
  }

  // No active flow — check if AI is enabled and route to AI
  const isEnabled = process.env.WHATSAPP_AI_ENABLED === "true";
  const apiKey = process.env.HACKCLUB_API_KEY;

  if (isEnabled && apiKey) {
    const reply = await handleAIQuery(user, messageText);
    await sendTextMessage(from, reply, user.id, "ai_response");
  } else {
    await sendTextMessage(
      from,
      `👋 Hi ${user.full_name}! I didn't understand that. Reply HELP to see commands.`,
      user.id
    );
  }
}
