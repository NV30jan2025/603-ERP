// ============================================
// WhatsApp Multi-Step Flows
// ============================================
// Handles stateful conversations like daily reports
// and leave applications.
// ============================================

import { getSupabase } from "../lib/supabase.js";
import { sendTextMessage } from "./client.js";
import { notifyLeaveRequestReceived } from "./notifications.js";
import { formatPhone } from "./helpers.js";

/** Session object from whatsapp_sessions table */
interface Session {
  id: string;
  whatsapp_number: string;
  user_id: string;
  current_flow: string;
  flow_step: number;
  flow_data: Record<string, any>;
  last_active: string;
}

/** User object */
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
 * Continue an active multi-step flow.
 * Routes to the appropriate flow handler based on session.current_flow.
 */
export async function continueFlow(
  user: WaUser,
  session: Session,
  message: string
): Promise<void> {
  const phone = formatPhone(user.whatsapp_number || session.whatsapp_number);

  switch (session.current_flow) {
    case "REPORT_FLOW":
      await handleReportFlow(phone, user, session, message);
      break;
    case "LEAVE_FLOW":
      await handleLeaveFlow(phone, user, session, message);
      break;
    case "REJECT_LEAVE":
      await handleRejectLeaveFlow(phone, user, session, message);
      break;
    default:
      await clearSession(session.whatsapp_number);
      await sendTextMessage(phone, "Session expired. Reply HELP to see commands.", user.id);
      break;
  }
}

// ── REPORT FLOW ──
// Step 1: Ask what they worked on → save
// Step 2: Ask about blockers → save
// Step 3: Ask productivity rating (1-5) → save & submit

async function handleReportFlow(
  phone: string,
  user: WaUser,
  session: Session,
  message: string
): Promise<void> {
  const supabase = getSupabase();
  const flowData = session.flow_data || {};

  switch (session.flow_step) {
    case 1: {
      // Save work done, ask about blockers
      flowData.work_done = message;
      await updateSession(session.whatsapp_number, 2, flowData);
      await sendTextMessage(phone, "Any blockers or issues? 🚧 (Reply 'none' if clear)", user.id);
      break;
    }

    case 2: {
      // Save blockers, ask for rating
      flowData.blockers = message.toUpperCase() === "NONE" ? "No blockers" : message;
      await updateSession(session.whatsapp_number, 3, flowData);
      await sendTextMessage(phone, "Rate your productivity today (1-5) ⭐", user.id);
      break;
    }

    case 3: {
      // Validate rating and submit report
      const rating = parseInt(message, 10);
      if (isNaN(rating) || rating < 1 || rating > 5) {
        await sendTextMessage(phone, "Please enter a number between 1 and 5 ⭐", user.id);
        return;
      }

      flowData.rating = rating;

      // Insert daily report
      await supabase.from("daily_reports").insert({
        user_id: user.id,
        work_done: flowData.work_done,
        blockers: flowData.blockers,
        productivity_rating: rating,
        report_date: new Date().toISOString().split("T")[0],
      });

      // Clear session
      await clearSession(session.whatsapp_number);

      // Notify manager if user has a location
      if (user.location_id) {
        // Find managers at this location
        const { data: managers } = await supabase
          .from("users")
          .select("id, full_name, whatsapp_number, whatsapp_opted_in")
          .eq("location_id", user.location_id)
          .in("role", ["manager", "admin"])
          .eq("is_active", true);

        if (managers) {
          for (const mgr of managers) {
            if (mgr.whatsapp_opted_in && mgr.whatsapp_number) {
              await sendTextMessage(
                formatPhone(mgr.whatsapp_number),
                `📝 Daily Report from ${user.full_name}\n\n*Work Done:* ${flowData.work_done}\n*Blockers:* ${flowData.blockers}\n*Rating:* ${'⭐'.repeat(rating)}`,
                mgr.id
              );
            }
          }
        }
      }

      await sendTextMessage(phone, `✅ Report submitted! Great work today, ${user.full_name} 🙌`, user.id);
      break;
    }

    default:
      await clearSession(session.whatsapp_number);
      await sendTextMessage(phone, "Something went wrong. Please try again with REPORT.", user.id);
  }
}

// ── LEAVE FLOW ──
// Step 1: Select leave type (from list reply)
// Step 2: Enter from date (DD/MM/YYYY)
// Step 3: Enter to date (DD/MM/YYYY)
// Step 4: Enter reason → submit

async function handleLeaveFlow(
  phone: string,
  user: WaUser,
  session: Session,
  message: string
): Promise<void> {
  const supabase = getSupabase();
  const flowData = session.flow_data || {};

  switch (session.flow_step) {
    case 1: {
      // Parse leave type from list reply ID or text
      let leaveType = message;
      if (message.startsWith("leave_type_")) {
        const typeMap: Record<string, string> = {
          leave_type_sick: "Sick",
          leave_type_casual: "Casual",
          leave_type_emergency: "Emergency",
          leave_type_wfh: "Work From Home",
        };
        leaveType = typeMap[message] || message;
      }
      flowData.leave_type = leaveType;
      await updateSession(session.whatsapp_number, 2, flowData);
      await sendTextMessage(phone, "From date? Reply in format DD/MM/YYYY 📅", user.id);
      break;
    }

    case 2: {
      // Validate from date
      const fromDate = parseDate(message);
      if (!fromDate) {
        await sendTextMessage(phone, "❌ Invalid date format. Please use DD/MM/YYYY (e.g., 25/05/2026)", user.id);
        return;
      }
      flowData.from_date = fromDate;
      await updateSession(session.whatsapp_number, 3, flowData);
      await sendTextMessage(phone, "To date? (DD/MM/YYYY) 📅", user.id);
      break;
    }

    case 3: {
      // Validate to date
      const toDate = parseDate(message);
      if (!toDate) {
        await sendTextMessage(phone, "❌ Invalid date format. Please use DD/MM/YYYY (e.g., 30/05/2026)", user.id);
        return;
      }
      // Check to >= from
      if (new Date(toDate) < new Date(flowData.from_date)) {
        await sendTextMessage(phone, "❌ To date must be on or after the from date. Try again:", user.id);
        return;
      }
      flowData.to_date = toDate;
      await updateSession(session.whatsapp_number, 4, flowData);
      await sendTextMessage(phone, "Reason for leave? 📝", user.id);
      break;
    }

    case 4: {
      // Save reason and submit
      flowData.reason = message;

      // Insert leave request
      const { data: leave } = await supabase.from("leave_requests").insert({
        user_id: user.id,
        leave_type: flowData.leave_type,
        from_date: flowData.from_date,
        to_date: flowData.to_date,
        reason: flowData.reason,
        status: "pending",
      }).select("id").single();

      // Clear session
      await clearSession(session.whatsapp_number);

      // Notify HR/manager
      if (leave?.id) {
        // Find HR/admin users
        const { data: approvers } = await supabase
          .from("users")
          .select("id")
          .in("role", ["hr", "admin"])
          .eq("is_active", true)
          .limit(3);

        if (approvers) {
          for (const approver of approvers) {
            await notifyLeaveRequestReceived(leave.id, approver.id);
          }
        }
      }

      const fromFormatted = formatDisplayDate(flowData.from_date);
      const toFormatted = formatDisplayDate(flowData.to_date);

      await sendTextMessage(
        phone,
        `✅ Leave request submitted!\n\n📅 ${fromFormatted} to ${toFormatted}\n⏳ Awaiting HR approval.`,
        user.id
      );
      break;
    }

    default:
      await clearSession(session.whatsapp_number);
      await sendTextMessage(phone, "Something went wrong. Please try again with LEAVE.", user.id);
  }
}

// ── REJECT LEAVE FLOW ──
// Step 1: Collect rejection reason → update leave & notify

async function handleRejectLeaveFlow(
  phone: string,
  user: WaUser,
  session: Session,
  message: string
): Promise<void> {
  const supabase = getSupabase();
  const leaveId = session.flow_data?.leave_id;

  if (!leaveId) {
    await clearSession(session.whatsapp_number);
    await sendTextMessage(phone, "❌ Session expired. Please try again.", user.id);
    return;
  }

  // Update leave request
  await supabase.from("leave_requests").update({
    status: "rejected",
    decided_by: user.id,
    rejection_reason: message,
  }).eq("id", leaveId);

  // Clear session
  await clearSession(session.whatsapp_number);

  // Notify employee
  const { notifyLeaveDecision } = await import("./notifications.js");
  await notifyLeaveDecision(leaveId, "rejected");

  await sendTextMessage(phone, "❌ Leave request rejected. The employee has been notified.", user.id);
}

// ── Utility Functions ──

/** Parse DD/MM/YYYY to YYYY-MM-DD */
function parseDate(input: string): string | null {
  const match = input.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;

  const [, dd, mm, yyyy] = match;
  const day = parseInt(dd, 10);
  const month = parseInt(mm, 10);
  const year = parseInt(yyyy, 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(year, month - 1, day);
  if (isNaN(date.getTime())) return null;

  return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
}

/** Format YYYY-MM-DD to DD/MM/YYYY for display */
function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
}

/** Update a session's flow step and data */
async function updateSession(
  whatsappNumber: string,
  step: number,
  flowData: Record<string, any>
): Promise<void> {
  const supabase = getSupabase();
  await supabase
    .from("whatsapp_sessions")
    .update({
      flow_step: step,
      flow_data: flowData,
      last_active: new Date().toISOString(),
    })
    .eq("whatsapp_number", whatsappNumber);
}

/** Clear/delete a session */
async function clearSession(whatsappNumber: string): Promise<void> {
  const supabase = getSupabase();
  await supabase
    .from("whatsapp_sessions")
    .delete()
    .eq("whatsapp_number", whatsappNumber);
}
