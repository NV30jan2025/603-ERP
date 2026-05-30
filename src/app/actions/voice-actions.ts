// ============================================
// AI Voice Actions — ERP Action Executor
// Bridges voice intents to actual ERP mutations
// ============================================

import { createAdminClient } from "@/lib/supabase/admin";
import { requireSession } from "@/lib/auth/authorization";
import type { SuggestedAction, VoiceActionResult } from "@/lib/ai/voice-engine";

// ---- Execute Confirmed Voice Action ----
export async function executeVoiceAction(
  action: SuggestedAction,
  userId: string,
  sessionId: string,
  locationId?: string | null
): Promise<VoiceActionResult> {
  const supabase = createAdminClient();

  try {
    switch (action.type) {
      case "create_work_log":
        return await executeWorkLog(supabase, userId, action.payload, sessionId);

      case "mark_attendance":
        return await executeAttendanceMark(supabase, userId, action.payload, sessionId);

      case "correct_attendance":
        return await executeAttendanceCorrection(supabase, userId, action.payload, sessionId);

      case "generate_report":
        return await executeReportGeneration(supabase, userId, action.payload, sessionId, locationId);

      case "create_task":
        return await executeTaskCreation(supabase, userId, action.payload, locationId);

      case "assign_task":
        return await executeTaskAssignment(supabase, userId, action.payload, locationId);

      case "create_escalation":
        return await executeEscalationCreation(supabase, userId, action.payload, locationId);

      case "submit_draft_report":
        return await executeSubmitDraftReport(supabase, userId, action.payload);

      default:
        return { success: false, message: `Unknown action type: ${action.type}` };
    }
  } catch (error: any) {
    console.error("[VoiceAction] Execution failed:", error);
    return { success: false, message: error.message || "Action execution failed" };
  }
}

// ---- Work Log Creation ----
async function executeWorkLog(
  supabase: any,
  userId: string,
  payload: Record<string, any>,
  sessionId: string
): Promise<VoiceActionResult> {
  const tasks = payload.tasks || [];
  if (tasks.length === 0) {
    return { success: false, message: "No tasks detected to log.", followUp: "Please describe what work you completed today." };
  }

  // 1. Fetch user location
  const { data: user } = await supabase.from("users").select("location_id").eq("id", userId).single();
  const locationId = user?.location_id;

  // 2. Insert each completed task into tasks table
  for (const task of tasks) {
    const { data: taskData, error: taskErr } = await supabase
      .from("tasks")
      .insert({
        title: task,
        description: `AI-generated work log from voice update: "${task}"`,
        priority: "medium",
        status: "completed",
        location_id: locationId || null,
        created_by: userId,
        assigned_to: userId,
        completed_at: new Date().toISOString(),
        progress_percent: 100,
      })
      .select("id")
      .single();

    if (taskErr) {
      console.error("Failed to insert completed task via voice:", taskErr);
      continue;
    }

    if (taskData) {
      // 3. Create task assignment
      await supabase.from("task_assignments").insert({
        task_id: taskData.id,
        user_id: userId,
        assigned_by: userId,
        assignment_type: "user",
      });

      // 4. Create task activity log
      await supabase.from("task_activity_logs").insert([
        {
          task_id: taskData.id,
          user_id: userId,
          action: "task_created",
          details: {
            title: task,
            priority: "medium",
            assignment_mode: "single",
            assignee_count: 1,
          },
        },
        {
          task_id: taskData.id,
          user_id: userId,
          action: "task_updated",
          details: {
            before: { status: "pending", progress_percent: 0 },
            after: { status: "completed", progress_percent: 100 },
          },
        }
      ]);
    }
  }

  // 5. Save as AI-generated report for review
  const { data: reportData, error: reportErr } = await supabase
    .from("ai_generated_reports")
    .insert({
      session_id: sessionId,
      user_id: userId,
      report_type: "eod",
      title: `Voice Work Log — ${new Date().toLocaleDateString("en-IN")}`,
      content: tasks.map((t: string, i: number) => `${i + 1}. ${t}`).join("\n"),
      structured_data: { tasks, source: "voice", raw_transcript: payload.raw_transcript },
      status: "draft",
      source_transcripts: [payload.raw_transcript],
    })
    .select("id")
    .single();

  if (reportErr) {
    return { success: false, message: "Failed to save work log draft: " + reportErr.message };
  }

  // 6. Log the voice action
  await supabase.from("ai_voice_action_logs").insert({
    session_id: sessionId,
    user_id: userId,
    action_type: "task_completed",
    action_payload: { tasks },
    result_status: "executed",
    executed_at: new Date().toISOString(),
    requires_confirmation: false,
  });

  return {
    success: true,
    message: `✅ Logged ${tasks.length} completed task(s) on your tasks sheet and created a draft EOD report.`,
    data: { taskCount: tasks.length, tasks, draftReportId: reportData?.id },
    followUp: "Would you like me to submit this report to your manager?",
    followUpAction: reportData?.id ? {
      type: "submit_draft_report",
      label: "Submit EOD Report",
      description: "Submit the generated EOD report to your manager",
      payload: {
        draftReportId: reportData.id,
      },
      requiresConfirmation: false,
    } : undefined
  };
}

// ---- Submit Draft Report ----
async function executeSubmitDraftReport(
  supabase: any,
  userId: string,
  payload: Record<string, any>
): Promise<VoiceActionResult> {
  const draftReportId = payload.draftReportId;
  if (!draftReportId) {
    return { success: false, message: "No draft report ID provided." };
  }

  // 1. Fetch draft report details
  const { data: draft, error: fetchErr } = await supabase
    .from("ai_generated_reports")
    .select("*")
    .eq("id", draftReportId)
    .single();

  if (fetchErr || !draft) {
    return { success: false, message: "Draft report not found: " + (fetchErr?.message || "") };
  }

  // 2. Fetch user location
  const { data: user } = await supabase.from("users").select("location_id").eq("id", userId).single();
  const locationId = user?.location_id;
  if (!locationId) {
    return { success: false, message: "User location not found. Cannot submit report." };
  }

  let mappedReportType = draft.report_type || "work_report";
  if (mappedReportType === "eod") mappedReportType = "end_of_day";
  else if (["weekly", "custom", "task_summary"].includes(mappedReportType)) mappedReportType = "work_report";
  else if (mappedReportType === "attendance_summary") mappedReportType = "compliance_report";

  // 3. Insert into the main "reports" table!
  const { data: report, error: reportErr } = await supabase
    .from("reports")
    .insert({
      user_id: userId,
      location_id: locationId,
      report_type: mappedReportType,
      content: draft.content,
      status: "submitted",
      submitted_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (reportErr) {
    return { success: false, message: "Failed to submit report: " + reportErr.message };
  }

  // 4. Update the draft report status to "submitted"
  await supabase
    .from("ai_generated_reports")
    .update({ status: "submitted" })
    .eq("id", draftReportId);

  // 5. Also insert report entry for completed work!
  await supabase.from("report_entries").insert({
    report_id: report.id,
    completed_work: draft.content,
  });

  return {
    success: true,
    message: "🚀 EOD report has been successfully submitted to your manager! You can view it on the Reports page."
  };
}

// ---- Attendance Mark ----
async function executeAttendanceMark(
  supabase: any,
  userId: string,
  payload: Record<string, any>,
  sessionId: string
): Promise<VoiceActionResult> {
  const now = new Date();
  const today = now.toISOString().split("T")[0];

  // Check existing attendance
  const { data: existing } = await supabase
    .from("attendance_logs")
    .select("id, check_in, check_out")
    .eq("user_id", userId)
    .gte("check_in", `${today}T00:00:00`)
    .lte("check_in", `${today}T23:59:59`)
    .maybeSingle();

  if (payload.action === "checkin") {
    if (existing?.check_in) {
      return { success: false, message: `You've already checked in today at ${new Date(existing.check_in).toLocaleTimeString("en-IN")}.` };
    }

    const { data: user } = await supabase.from("users").select("location_id").eq("id", userId).single();
    const { error } = await supabase.from("attendance_logs").insert({
      user_id: userId,
      check_in: now.toISOString(),
      status: "present",
      location_id: user?.location_id,
    });

    if (error) return { success: false, message: "Attendance check-in failed: " + error.message };

    // Log AI attendance action
    await supabase.from("ai_attendance_actions").insert({
      session_id: sessionId,
      user_id: userId,
      action_type: "checkin",
      attendance_date: today,
      check_in_time: now.toTimeString().slice(0, 5),
      user_confirmed: true,
      confirmed_at: now.toISOString(),
    });

    return {
      success: true,
      message: `✅ Checked in at ${now.toLocaleTimeString("en-IN")}. ${now.getHours() > 10 ? "⚠️ Marked as late arrival." : "On time!"}`,
    };
  }

  if (payload.action === "checkout") {
    if (!existing?.check_in) {
      return { success: false, message: "You haven't checked in today. Would you like to check in first?" };
    }
    if (existing?.check_out) {
      return { success: false, message: `Already checked out at ${new Date(existing.check_out).toLocaleTimeString("en-IN")}.` };
    }

    const { error } = await supabase
      .from("attendance_logs")
      .update({ check_out: now.toISOString() })
      .eq("id", existing.id);

    if (error) return { success: false, message: "Checkout failed: " + error.message };

    await supabase.from("ai_attendance_actions").insert({
      session_id: sessionId,
      user_id: userId,
      action_type: "checkout",
      attendance_date: today,
      check_out_time: now.toTimeString().slice(0, 5),
      user_confirmed: true,
      confirmed_at: now.toISOString(),
    });

    return { success: true, message: `✅ Checked out at ${now.toLocaleTimeString("en-IN")}. Have a great evening!` };
  }

  return { success: false, message: "Unknown attendance action." };
}

// ---- Attendance Correction ----
async function executeAttendanceCorrection(
  supabase: any,
  userId: string,
  payload: Record<string, any>,
  sessionId: string
): Promise<VoiceActionResult> {
  const times = payload.times || [];
  if (times.length === 0) {
    return { success: false, message: "No time provided for correction.", followUp: "What time did you arrive at the office?" };
  }

  const today = new Date().toISOString().split("T")[0];
  const checkInTime = times[0]; // e.g., "9:30 am"
  const checkOutTime = times[1];

  // Parse time string to ISO
  const parseTimeToISO = (timeStr: string, date: string) => {
    const match = timeStr.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if (!match) return null;
    let hours = parseInt(match[1]);
    const minutes = parseInt(match[2] || "0");
    const period = match[3]?.toLowerCase();
    if (period === "pm" && hours < 12) hours += 12;
    if (period === "am" && hours === 12) hours = 0;
    return `${date}T${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:00`;
  };

  const checkIn = parseTimeToISO(checkInTime, today);
  if (!checkIn) return { success: false, message: `Could not parse time "${checkInTime}". Please say it like "9:30 AM".` };

  const { data: user } = await supabase.from("users").select("location_id").eq("id", userId).single();

  // Check for existing
  const { data: existing } = await supabase
    .from("attendance_logs")
    .select("id")
    .eq("user_id", userId)
    .gte("check_in", `${today}T00:00:00`)
    .lte("check_in", `${today}T23:59:59`)
    .maybeSingle();

  if (existing) {
    // Update existing
    const updatePayload: any = { check_in: checkIn };
    if (checkOutTime) {
      const co = parseTimeToISO(checkOutTime, today);
      if (co) updatePayload.check_out = co;
    }
    await supabase.from("attendance_logs").update(updatePayload).eq("id", existing.id);
  } else {
    // Create new
    const insertPayload: any = {
      user_id: userId,
      check_in: checkIn,
      status: "present",
      location_id: user?.location_id,
    };
    if (checkOutTime) {
      const co = parseTimeToISO(checkOutTime, today);
      if (co) insertPayload.check_out = co;
    }
    await supabase.from("attendance_logs").insert(insertPayload);
  }

  // Log the correction
  await supabase.from("ai_attendance_actions").insert({
    session_id: sessionId,
    user_id: userId,
    action_type: "correction",
    attendance_date: today,
    check_in_time: checkIn.split("T")[1]?.slice(0, 5),
    check_out_time: checkOutTime ? parseTimeToISO(checkOutTime, today)?.split("T")[1]?.slice(0, 5) : null,
    correction_reason: `Voice-assisted correction: "${payload.raw_transcript}"`,
    ai_detected: true,
    user_confirmed: true,
    confirmed_at: new Date().toISOString(),
    hr_notified: true,
  });

  return {
    success: true,
    message: `✅ Attendance corrected — check-in at ${checkInTime}${checkOutTime ? `, check-out at ${checkOutTime}` : ""}. HR has been notified.`,
  };
}

// ---- Report Generation ----
async function executeReportGeneration(
  supabase: any,
  userId: string,
  payload: Record<string, any>,
  sessionId: string,
  locationId?: string | null
): Promise<VoiceActionResult> {
  const tasks = payload.tasks || [];
  const now = new Date();
  const hour = now.getHours();
  const reportType = hour < 12 ? "morning" : hour < 16 ? "midday" : "eod";

  const content = tasks.length > 0
    ? tasks.map((t: string, i: number) => `${i + 1}. ${t}`).join("\n")
    : `Voice update: "${payload.raw_transcript}"`;

  const { data, error } = await supabase.from("ai_generated_reports").insert({
    session_id: sessionId,
    user_id: userId,
    report_type: reportType,
    title: `${reportType.toUpperCase()} Report — ${now.toLocaleDateString("en-IN")}`,
    content,
    structured_data: { tasks, reportType, generatedAt: now.toISOString() },
    status: "draft",
    source_transcripts: [payload.raw_transcript],
    location_id: locationId,
  }).select("id").single();

  if (error) return { success: false, message: "Report generation failed: " + error.message };

  return {
    success: true,
    message: `✅ ${reportType.toUpperCase()} report generated as draft. ${tasks.length} item(s) included.`,
    data: { reportId: data?.id, reportType },
    followUp: "Would you like to review and submit this report?",
    followUpAction: data?.id ? {
      type: "submit_draft_report",
      label: "Submit Report",
      description: "Submit the generated report to your manager",
      payload: {
        draftReportId: data.id,
      },
      requiresConfirmation: false,
    } : undefined
  };
}

// ---- Task Creation ----
async function executeTaskCreation(
  supabase: any,
  userId: string,
  payload: Record<string, any>,
  locationId?: string | null
): Promise<VoiceActionResult> {
  const title = payload.raw_transcript?.slice(0, 100) || "Voice-created task";

  const { data: user } = await supabase.from("users").select("location_id").eq("id", userId).single();

  const { data, error } = await supabase.from("tasks").insert({
    title,
    description: `Created via voice: "${payload.raw_transcript}"`,
    priority: payload.priority || "medium",
    status: "pending",
    location_id: locationId || user?.location_id,
    created_by: userId,
  }).select("id").single();

  if (error) return { success: false, message: "Task creation failed: " + error.message };

  return {
    success: true,
    message: `✅ Task created: "${title}"`,
    data: { taskId: data?.id },
  };
}

// ---- Task Assignment ----
async function executeTaskAssignment(
  supabase: any,
  userId: string,
  payload: Record<string, any>,
  locationId?: string | null
): Promise<VoiceActionResult> {
  const roles = payload.target_roles || [];
  const locations = payload.target_locations || [];

  // Find target users
  let query = supabase.from("users").select("id, full_name, role, location_id");
  if (roles.length > 0) query = query.in("role", roles);
  if (locationId) query = query.eq("location_id", locationId);

  const { data: targetUsers } = await query;
  if (!targetUsers || targetUsers.length === 0) {
    return { success: false, message: "No matching employees found for assignment." };
  }

  const title = payload.raw_transcript?.slice(0, 100) || "Voice-assigned task";

  // Create tasks for each user
  const taskInserts = targetUsers.map((u: any) => ({
    title,
    description: `Voice-assigned: "${payload.raw_transcript}"`,
    priority: payload.priority || "medium",
    status: "pending",
    assigned_to: u.id,
    location_id: u.location_id,
    created_by: userId,
  }));

  const { error } = await supabase.from("tasks").insert(taskInserts);
  if (error) return { success: false, message: "Task assignment failed: " + error.message };

  return {
    success: true,
    message: `✅ Task assigned to ${targetUsers.length} team member(s).`,
    data: { assignedCount: targetUsers.length },
  };
}

// ---- Escalation Creation ----
async function executeEscalationCreation(
  supabase: any,
  userId: string,
  payload: Record<string, any>,
  locationId?: string | null
): Promise<VoiceActionResult> {
  const { data: user } = await supabase.from("users").select("location_id").eq("id", userId).single();

  const { data, error } = await supabase.from("escalation_incidents").insert({
    title: payload.raw_transcript?.slice(0, 100) || "Voice-reported incident",
    description: `Voice-reported: "${payload.raw_transcript}"`,
    severity: payload.priority === "urgent" || payload.priority === "critical" ? "critical" : "high",
    status: "open",
    reported_by: userId,
    location_id: locationId || user?.location_id,
  }).select("id").single();

  if (error) return { success: false, message: "Escalation creation failed: " + error.message };

  return {
    success: true,
    message: `🚨 Escalation created and routed. ID: ${data?.id?.slice(0, 8)}`,
    data: { escalationId: data?.id },
  };
}

// ---- AI Report Generation from Conversation ----
export async function generateAIReportFromVoice(
  userId: string,
  sessionId: string,
  reportType: string = "eod"
): Promise<VoiceActionResult> {
  const supabase = createAdminClient();

  // Fetch all commands from this session
  const { data: commands } = await supabase
    .from("ai_voice_commands")
    .select("raw_transcript, intent, extracted_entities")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });

  if (!commands || commands.length === 0) {
    return { success: false, message: "No voice data in this session to generate a report from." };
  }

  // Extract all task items from the session
  const allTasks: string[] = [];
  const transcripts: string[] = [];
  for (const cmd of commands) {
    transcripts.push(cmd.raw_transcript);
    const entities = cmd.extracted_entities as Record<string, any>;
    if (entities?.taskItems) {
      allTasks.push(...entities.taskItems);
    }
  }

  const content = allTasks.length > 0
    ? allTasks.map((t, i) => `${i + 1}. ${t}`).join("\n")
    : transcripts.join("\n---\n");

  const { data, error } = await supabase.from("ai_generated_reports").insert({
    session_id: sessionId,
    user_id: userId,
    report_type: reportType,
    title: `AI ${reportType.toUpperCase()} Report — ${new Date().toLocaleDateString("en-IN")}`,
    content,
    structured_data: { tasks: allTasks, commandCount: commands.length },
    status: "draft",
    source_transcripts: transcripts,
  }).select("id").single();

  if (error) return { success: false, message: error.message };

  return {
    success: true,
    message: `✅ AI-generated ${reportType.toUpperCase()} report created with ${allTasks.length} item(s) from ${commands.length} voice command(s).`,
    data: { reportId: data?.id },
  };
}
