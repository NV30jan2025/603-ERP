// ============================================
// Analytics Actions — Enterprise Analytics Aggregation
// ============================================
import { createAdminClient } from "@/lib/supabase/admin";
import { requireSession, requirePermission, getScopedLocationId } from "@/lib/auth/authorization";

export async function getEnterpriseAnalytics() {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "analytics:view");

  const scopedLocation = getScopedLocationId(session.user);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // Run all analytics queries in parallel
  const [
    employeeCountRes,
    activeTasksRes,
    completedTasksRes,
    pendingLeavesRes,
    approvedLeavesRes,
    attendanceTodayRes,
    lateTodayRes,
    absentTodayRes,
    pendingApprovalsRes,
    escalationsRes,
    announcementsRes,
    recentHiresRes,
  ] = await Promise.all([
    supabase.from("employees").select("*", { count: "exact", head: true }).is("deleted_at", null),
    supabase.from("tasks").select("*", { count: "exact", head: true }).in("status", ["pending", "in_progress"]),
    supabase.from("tasks").select("*", { count: "exact", head: true }).eq("status", "completed").gte("updated_at", thirtyDaysAgo),
    supabase.from("leave_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("leave_requests").select("*", { count: "exact", head: true }).eq("status", "approved").gte("created_at", thirtyDaysAgo),
    supabase.from("attendance_logs").select("*", { count: "exact", head: true }).eq("date", today),
    supabase.from("attendance_logs").select("*", { count: "exact", head: true }).eq("date", today).eq("status", "late"),
    supabase.from("attendance_logs").select("*", { count: "exact", head: true }).eq("date", today).eq("status", "absent"),
    supabase.from("approval_requests").select("*", { count: "exact", head: true }).in("status", ["pending", "in_review"]),
    supabase.from("escalation_incidents").select("*", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("announcements").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("employees").select("id, user_id, created_at").is("deleted_at", null).gte("created_at", thirtyDaysAgo).order("created_at", { ascending: false }).limit(5),
  ]);

  return {
    workforce: {
      totalEmployees: employeeCountRes.count ?? 0,
      recentHires: recentHiresRes.data?.length ?? 0,
    },
    tasks: {
      active: activeTasksRes.count ?? 0,
      completedThisMonth: completedTasksRes.count ?? 0,
    },
    leaves: {
      pending: pendingLeavesRes.count ?? 0,
      approvedThisMonth: approvedLeavesRes.count ?? 0,
    },
    attendance: {
      checkedInToday: attendanceTodayRes.count ?? 0,
      lateToday: lateTodayRes.count ?? 0,
      absentToday: absentTodayRes.count ?? 0,
    },
    approvals: {
      pending: pendingApprovalsRes.count ?? 0,
    },
    escalations: {
      open: escalationsRes.count ?? 0,
    },
    communications: {
      activeAnnouncements: announcementsRes.count ?? 0,
    },
  };
}

export async function getAttendanceTrends(days: number = 14) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "analytics:view");

  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    .toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const { data, error } = await supabase
    .from("attendance_logs")
    .select("date, status")
    .gte("date", startDate)
    .order("date", { ascending: true });

  if (error) throw new Error(error.message);

  // Aggregate by date
  const trendMap = new Map<string, { present: number; late: number; absent: number; half_day: number }>();
  
  for (const log of data || []) {
    const existing = trendMap.get(log.date) || { present: 0, late: 0, absent: 0, half_day: 0 };
    const status = log.status as keyof typeof existing;
    if (status in existing) {
      existing[status]++;
    }
    trendMap.set(log.date, existing);
  }

  return Array.from(trendMap.entries()).map(([date, counts]) => ({
    date,
    ...counts,
    total: counts.present + counts.late + counts.half_day,
  }));
}

export async function getLeaveAnalytics() {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "analytics:view");

  const currentYear = new Date().getFullYear().toString();

  // Get leave requests for current year
  const { data: leaveData, error } = await supabase
    .from("leave_requests")
    .select("leave_type, status, total_days")
    .gte("created_at", `${currentYear}-01-01`)
    .lte("created_at", `${currentYear}-12-31`);

  if (error) throw new Error(error.message);

  const byType: Record<string, { total: number; approved: number; rejected: number; pending: number }> = {};

  for (const req of leaveData || []) {
    if (!byType[req.leave_type]) {
      byType[req.leave_type] = { total: 0, approved: 0, rejected: 0, pending: 0 };
    }
    byType[req.leave_type].total += Number(req.total_days);
    if (req.status === "approved") byType[req.leave_type].approved += Number(req.total_days);
    if (req.status === "rejected") byType[req.leave_type].rejected += Number(req.total_days);
    if (req.status === "pending") byType[req.leave_type].pending += Number(req.total_days);
  }

  return {
    byType,
    totalRequests: leaveData?.length ?? 0,
    totalDaysRequested: leaveData?.reduce((sum, r) => sum + Number(r.total_days), 0) ?? 0,
  };
}

export async function getApprovalAnalytics() {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "analytics:view");

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("approval_requests")
    .select("workflow_type, status, created_at, final_approved_at")
    .gte("created_at", thirtyDaysAgo);

  if (error) throw new Error(error.message);

  const byWorkflow: Record<string, { total: number; approved: number; rejected: number; pending: number }> = {};
  let totalProcessingTime = 0;
  let processedCount = 0;

  for (const req of data || []) {
    if (!byWorkflow[req.workflow_type]) {
      byWorkflow[req.workflow_type] = { total: 0, approved: 0, rejected: 0, pending: 0 };
    }
    byWorkflow[req.workflow_type].total++;
    if (req.status === "approved") {
      byWorkflow[req.workflow_type].approved++;
      if (req.final_approved_at) {
        const processingMs = new Date(req.final_approved_at).getTime() - new Date(req.created_at).getTime();
        totalProcessingTime += processingMs;
        processedCount++;
      }
    }
    if (req.status === "rejected") byWorkflow[req.workflow_type].rejected++;
    if (["pending", "in_review"].includes(req.status)) byWorkflow[req.workflow_type].pending++;
  }

  return {
    byWorkflow,
    totalRequests: data?.length ?? 0,
    avgProcessingHours: processedCount > 0
      ? Math.round((totalProcessingTime / processedCount) / (1000 * 60 * 60) * 10) / 10
      : 0,
  };
}
