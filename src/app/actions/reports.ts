

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  canAccessLocation,
  canReviewReports,
  getScopedLocationId,
  requirePermission,
  requireSession,
} from "@/lib/auth/authorization";
import { createNotification } from "@/app/actions/notifications";
import type { ReportStatus, ReportType } from "@/types";

interface ReportEntryInput {
  completed_work?: string;
  pending_work?: string;
  blockers?: string;
  employee_updates?: string;
  location_updates?: string;
  notes?: string;
  metadata?: Record<string, any>;
}

interface ReportAttachmentInput {
  path: string;
  fileName: string;
  signedUrl: string;
  mimeType?: string;
  fileSize?: number;
}

interface SubmitReportInput {
  user_id?: string;
  location_id: string;
  report_type: ReportType;
  content: string;
  entries?: ReportEntryInput;
  attachments?: ReportAttachmentInput[];
}

export async function getReports(type?: ReportType | string, locationId?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "reports:read");

  let query = supabase
    .from("reports")
    .select(`
      *,
      users!reports_user_id_fkey (id, full_name, role),
      locations (id, name)
    `)
    .order("created_at", { ascending: false });

  if (type) {
    query = query.eq("report_type", type);
  }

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
    console.error("Error fetching reports:", error);
    return [];
  }

  return data ?? [];
}

export async function submitReport(reportData: SubmitReportInput) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "reports:create");

  const payloadUserId = reportData.user_id ?? session.user.id;
  if (payloadUserId !== session.user.id && session.user.role === "employee") {
    throw new Error("Employees can only submit their own reports");
  }
  if (!canAccessLocation(session.user, reportData.location_id)) {
    throw new Error("Location access denied");
  }

  const { data, error } = await supabase
    .from("reports")
    .insert({
      user_id: payloadUserId,
      location_id: reportData.location_id,
      report_type: reportData.report_type,
      content: reportData.content,
      status: "submitted",
      submitted_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (error) {
    console.error("Error submitting report:", error);
    throw new Error(error.message);
  }

  if (reportData.entries) {
    const { error: entryError } = await supabase.from("report_entries").insert({
      report_id: data.id,
      completed_work: reportData.entries.completed_work ?? null,
      pending_work: reportData.entries.pending_work ?? null,
      blockers: reportData.entries.blockers ?? null,
      employee_updates: reportData.entries.employee_updates ?? null,
      location_updates: reportData.entries.location_updates ?? null,
      notes: reportData.entries.notes ?? null,
      metadata: reportData.entries.metadata ?? {},
    });

    if (entryError) {
      console.error("Error creating report entries:", entryError);
      throw new Error(entryError.message);
    }
  }

  if (reportData.attachments?.length) {
    const attachmentRows = reportData.attachments.map((attachment) => ({
      report_id: data.id,
      file_path: attachment.path,
      file_url: attachment.signedUrl,
      file_name: attachment.fileName,
      mime_type: attachment.mimeType ?? null,
      file_size: attachment.fileSize ?? null,
      uploaded_by: session.user.id,
    }));

    const { error: attachmentError } = await supabase.from("report_attachments").insert(attachmentRows);
    if (attachmentError) {
      console.error("Error creating report attachments:", attachmentError);
      throw new Error(attachmentError.message);
    }
  }

  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "submit",
    entity_type: "report",
    entity_id: data.id,
    new_values: data,
  });

  const { data: reviewerUsers } = await supabase
    .from("users")
    .select("id")
    .in("role", ["manager", "director", "main_admin"])
    .eq("is_active", true)
    .eq("location_id", reportData.location_id);

  for (const reviewer of reviewerUsers ?? []) {
    await createNotification({
      userId: reviewer.id,
      title: "New report submitted",
      message: `A ${reportData.report_type.replace("_", "-")} report is awaiting review`,
      type: "report_reminder",
      actionUrl: "/dashboard/reports",
      entityType: "report",
      entityId: data.id,
    });
  }

  // ── INTERCONNECTION: Report Blockers → Auto-Create Manager Task ──
  // If the report contains blockers, auto-generate a task for the location manager
  if (reportData.entries?.blockers && reportData.entries.blockers.trim().length > 0) {
    try {
      const { data: managers } = await supabase
        .from("users")
        .select("id")
        .in("role", ["manager", "director"])
        .eq("location_id", reportData.location_id)
        .eq("is_active", true)
        .limit(1);

      const managerId = managers?.[0]?.id;
      if (managerId) {
        await supabase.from("tasks").insert({
          title: `[Blocker] ${reportData.report_type.replace("_", " ")} report – action needed`,
          description: `Reported by ${session.user.name || "Employee"}:\n\n${reportData.entries.blockers}`,
          assigned_to: managerId,
          assigned_by: session.user.id,
          location_id: reportData.location_id,
          priority: "high",
          status: "pending",
        });

        await createNotification({
          userId: managerId,
          title: "Blocker escalated from report",
          message: `A blocker has been auto-escalated: "${reportData.entries.blockers.substring(0, 80)}..."`,
          type: "task_assigned",
          actionUrl: "/dashboard/tasks",
          entityType: "report",
          entityId: data.id,
        });
      }
    } catch (blockerErr) {
      console.warn("Failed to create blocker task:", blockerErr);
    }
  }

  // ── INTERCONNECTION: Community Incident → Approval Escalation ──
  if (reportData.report_type === "community_incident") {
    try {
      const { data: directors } = await supabase
        .from("users")
        .select("id")
        .in("role", ["director", "main_admin"])
        .eq("is_active", true)
        .limit(3);

      for (const dir of directors ?? []) {
        await createNotification({
          userId: dir.id,
          title: "⚠ Community Incident Reported",
          message: `Incident at ${reportData.location_id}: "${reportData.content.substring(0, 100)}..."`,
          type: "approval_notice",
          actionUrl: "/dashboard/reports",
          entityType: "report",
          entityId: data.id,
        });
      }
    } catch (incidentErr) {
      console.warn("Failed to escalate incident:", incidentErr);
    }
  }

  revalidatePath("/dashboard/reports");
  revalidatePath("/dashboard");
  return data;
}

async function updateReportStatus(id: string, status: ReportStatus, reason?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "reports:update");

  if (!canReviewReports(session.user.role)) {
    throw new Error("You are not allowed to review reports");
  }

  const { data: existing, error: existingError } = await supabase
    .from("reports")
    .select("*")
    .eq("id", id)
    .single();

  if (existingError || !existing) {
    throw new Error("Report not found");
  }

  if (!canAccessLocation(session.user, existing.location_id)) {
    throw new Error("Location access denied");
  }

  const updatePayload: Record<string, unknown> = {
    status,
    reviewed_by: session.user.id,
  };

  if (status === "approved") {
    updatePayload.approved_by = session.user.id;
    updatePayload.approved_at = new Date().toISOString();
  }

  if (status === "rejected") {
    updatePayload.rejected_by = session.user.id;
    updatePayload.rejected_at = new Date().toISOString();
    updatePayload.rejection_reason = reason ?? "Rejected during review";
  }

  const { data, error } = await supabase.from("reports").update(updatePayload).eq("id", id).select("*").single();
  if (error) {
    console.error("Error updating report status:", error);
    throw new Error(error.message);
  }

  await supabase.from("report_reviews").insert({
    report_id: id,
    reviewer_id: session.user.id,
    action: status === "approved" ? "approved" : status === "rejected" ? "rejected" : "reviewed",
    reason: reason ?? null,
  });

  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: status,
    entity_type: "report",
    entity_id: id,
    old_values: existing,
    new_values: data,
  });

  await createNotification({
    userId: existing.user_id,
    title: status === "rejected" ? "Report rejected" : "Report reviewed",
    message:
      status === "rejected"
        ? `Your report was rejected: ${reason ?? "Please revise and resubmit"}`
        : `Your report status changed to ${status}`,
    type: status === "rejected" ? "rejection_notice" : "approval_notice",
    actionUrl: "/dashboard/reports",
    entityType: "report",
    entityId: id,
  });

  revalidatePath("/dashboard/reports");
  revalidatePath("/dashboard");
  return data;
}

export async function reviewReport(id: string) {
  return updateReportStatus(id, "reviewed");
}

export async function approveReport(id: string) {
  return updateReportStatus(id, "approved");
}

export async function rejectReport(id: string, reason: string) {
  return updateReportStatus(id, "rejected", reason);
}

export async function getReportDetail(id: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "reports:read");

  const { data: report, error } = await supabase
    .from("reports")
    .select(`
      *,
      users!reports_user_id_fkey (id, full_name, role, email),
      locations (id, name)
    `)
    .eq("id", id)
    .single();

  if (error || !report) {
    throw new Error("Report not found");
  }
  if (session.user.role === "employee" && report.user_id !== session.user.id) {
    throw new Error("Forbidden");
  }
  if (!canAccessLocation(session.user, report.location_id)) {
    throw new Error("Forbidden");
  }

  const [{ data: entries }, { data: attachments }, { data: reviews }] = await Promise.all([
    supabase.from("report_entries").select("*").eq("report_id", id).order("created_at", { ascending: false }),
    supabase.from("report_attachments").select("*").eq("report_id", id).order("created_at", { ascending: false }),
    supabase
      .from("report_reviews")
      .select("*, users (id, full_name)")
      .eq("report_id", id)
      .order("created_at", { ascending: false }),
  ]);

  return {
    report,
    entries: entries ?? [],
    attachments: attachments ?? [],
    reviews: reviews ?? [],
  };
}

export async function getReportSummary() {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "reports:read");

  const scopedLocation = getScopedLocationId(session.user);
  
  let query = supabase.from("reports").select("status, report_type", { count: "exact" });
  
  if (scopedLocation) {
    query = query.eq("location_id", scopedLocation);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching report summary:", error);
    return null;
  }

  const stats = {
    total: data.length,
    pending: data.filter(r => r.status === "submitted").length,
    reviewed: data.filter(r => r.status === "reviewed").length,
    approved: data.filter(r => r.status === "approved").length,
    rejected: data.filter(r => r.status === "rejected").length,
    types: {} as Record<string, number>,
  };

  data.forEach(r => {
    stats.types[r.report_type] = (stats.types[r.report_type] || 0) + 1;
  });

  return stats;
}

export async function generateAttendanceComplianceReport(month?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "reports:create");

  const targetMonth = month || new Date().toISOString().substring(0, 7); // YYYY-MM
  const startDate = `${targetMonth}-01`;
  const nextMonth = new Date(targetMonth);
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  const endDate = nextMonth.toISOString().substring(0, 10);

  // Fetch all attendance logs for the month
  let query = supabase
    .from("attendance_logs")
    .select(`
      *,
      users (id, full_name, role, email),
      locations (id, name)
    `)
    .gte("date", startDate)
    .lt("date", endDate);

  const scopedLocation = getScopedLocationId(session.user);
  if (scopedLocation) {
    query = query.eq("location_id", scopedLocation);
  }

  const { data: logs, error } = await query;
  if (error) {
    throw new Error("Failed to fetch attendance data");
  }

  // Fetch flags for the month
  let flagsQuery = supabase
    .from("attendance_flags")
    .select("*")
    .gte("created_at", startDate)
    .lt("created_at", endDate);

  if (scopedLocation) {
    // Flags table might not have location_id directly, need to join or filter by user_id
    // But for now let's assume we want flags for the scoped users
    const userIds = logs?.map(l => l.user_id) || [];
    if (userIds.length > 0) {
      flagsQuery = flagsQuery.in("user_id", userIds);
    }
  }

  const { data: flags, error: flagsError } = await flagsQuery;
  if (flagsError) {
    console.error("Error fetching flags for compliance report:", flagsError);
  }

  // Calculate compliance metrics
  const totalLogs = logs?.length || 0;
  const lateLogs = logs?.filter(l => l.status === "late") || [];
  const halfDayLogs = logs?.filter(l => l.status === "half_day") || [];
  const missingCheckOuts = logs?.filter(l => l.check_in && !l.check_out && l.date < new Date().toISOString().substring(0, 10)) || [];
  
  // Group by user for individual compliance tracking
  const userCompliance: Record<string, any> = {};
  logs?.forEach(log => {
    const userId = log.users?.id;
    if (!userId) return;
    if (!userCompliance[userId]) {
      userCompliance[userId] = {
        name: log.users.full_name,
        role: log.users.role,
        total: 0,
        late: 0,
        half_day: 0,
        missing_checkout: 0,
      };
    }
    userCompliance[userId].total++;
    if (log.status === "late") userCompliance[userId].late++;
    if (log.status === "half_day") userCompliance[userId].half_day++;
    if (log.check_in && !log.check_out && log.date < new Date().toISOString().substring(0, 10)) {
      userCompliance[userId].missing_checkout++;
    }
  });

  const summaryText = `Attendance Compliance Report for ${targetMonth}. 
Total Logs: ${totalLogs}
Late Arrivals: ${lateLogs.length}
Half Days: ${halfDayLogs.length}
Missing Check-outs: ${missingCheckOuts.length}
Overall Punctuality: ${totalLogs ? (((totalLogs - lateLogs.length) / totalLogs) * 100).toFixed(1) : 0}%

Governance & Flags:
Total Flags Generated: ${flags?.length || 0}
Resolved/Dismissed: ${flags?.filter(f => f.resolved === true).length || 0}
Pending Resolution: ${flags?.filter(f => f.resolved === false).length || 0}
Resolution Rate: ${flags?.length ? (((flags.filter(f => f.resolved === true).length) / flags.length) * 100).toFixed(1) : 0}%`;

  // Get a valid location_id for the report
  let locationId = scopedLocation;
  if (!locationId && logs && logs.length > 0) {
    locationId = logs[0].location_id;
  }
  
  // If still no location, we need a fallback that exists in the DB
  if (!locationId) {
    const { data: loc } = await supabase.from("locations").select("id").limit(1).single();
    locationId = loc?.id;
  }

  // Create the report record
  const { data: report, error: reportError } = await supabase
    .from("reports")
    .insert({
      user_id: session.user.id,
      location_id: locationId,
      report_type: "compliance_report",
      content: summaryText,
      status: "submitted",
      submitted_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (reportError) {
    console.error("Error creating compliance report:", reportError);
    throw new Error("Failed to save compliance report: " + reportError.message);
  }

  // Save detailed entries
  await supabase.from("report_entries").insert({
    report_id: report.id,
    notes: JSON.stringify({
      month: targetMonth,
      stats: {
        late: lateLogs.length,
        half_day: halfDayLogs.length,
        missing_checkout: missingCheckOuts.length,
        flags_total: flags?.length || 0,
        flags_resolved: flags?.filter(f => f.resolved === true).length || 0,
        flags_pending: flags?.filter(f => f.resolved === false).length || 0,
      },
      user_details: userCompliance,
    }),
    metadata: {
      generated_by: session.user.id,
      system_generated: true,
    }
  });

  // Audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "generate_compliance",
    entity_type: "report",
    entity_id: report.id,
    new_values: { month: targetMonth, summary: summaryText },
  });

  revalidatePath("/dashboard/attendance");
  revalidatePath("/dashboard/reports");

  return { success: true, reportId: report.id };
}

