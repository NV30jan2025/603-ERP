

import { createAdminClient } from "@/lib/supabase/admin";
import { getScopedLocationId, requirePermission, requireSession } from "@/lib/auth/authorization";

export async function getDashboardStats() {
  const supabase = createAdminClient();
  const session = await requireSession();
  
  const isClient = session.user.role === "client";
  const userId = session.user.id;

  if (isClient) {
    const [
      paymentsRes,
      pendingInvoicesRes,
      totalInvoicesRes,
      receiptsRes,
    ] = await Promise.all([
      supabase.from("client_payments").select("*", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("invoices").select("*", { count: "exact", head: true }).eq("user_id", userId).eq("status", "sent"),
      supabase.from("invoices").select("*", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("payment_receipts").select("*", { count: "exact", head: true }).eq("uploaded_by", userId),
    ]);

    return {
      isClient: true,
      totalPayments: paymentsRes.count ?? 0,
      pendingInvoices: pendingInvoicesRes.count ?? 0,
      totalInvoices: totalInvoicesRes.count ?? 0,
      uploadedReceipts: receiptsRes.count ?? 0,
    };
  }

  requirePermission(session.user.role, "dashboard:analytics");

  const scopedLocation = getScopedLocationId(session.user);
  const isEmployee = session.user.role === "employee";

  const [
    locationsRes,
    clientsRes,
    employeesRes,
    activeTasksRes,
    overdueTasksRes,
    pendingReportsRes,
    attendanceTodayRes,
    lateTodayRes,
    todayLogRes,
    pendingLeavesRes,
    pendingApprovalsRes,
  ] = await Promise.all([
    supabase.from("locations").select("*", { count: "exact", head: true }).is("deleted_at", null),
    scopedLocation
      ? supabase
          .from("clients")
          .select("*", { count: "exact", head: true })
          .is("deleted_at", null)
          .eq("location_id", scopedLocation)
      : supabase.from("clients").select("*", { count: "exact", head: true }).is("deleted_at", null),
    scopedLocation
      ? supabase
          .from("employees")
          .select("*", { count: "exact", head: true })
          .is("deleted_at", null)
          .eq("location_id", scopedLocation)
      : supabase.from("employees").select("*", { count: "exact", head: true }).is("deleted_at", null),
    isEmployee
      ? supabase
          .from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("assigned_to", userId)
          .in("status", ["pending", "in_progress", "reviewed"])
      : scopedLocation
      ? supabase
          .from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("location_id", scopedLocation)
          .in("status", ["pending", "in_progress", "reviewed"])
      : supabase.from("tasks").select("*", { count: "exact", head: true }).in("status", ["pending", "in_progress", "reviewed"]),
    isEmployee
      ? supabase
          .from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("assigned_to", userId)
          .lt("due_date", new Date().toISOString())
          .neq("status", "completed")
      : scopedLocation
      ? supabase
          .from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("location_id", scopedLocation)
          .lt("due_date", new Date().toISOString())
          .neq("status", "completed")
      : supabase
          .from("tasks")
          .select("*", { count: "exact", head: true })
          .lt("due_date", new Date().toISOString())
          .neq("status", "completed"),
    isEmployee
      ? supabase
          .from("reports")
          .select("*", { count: "exact", head: true })
          .eq("user_id", userId)
          .eq("status", "submitted")
      : scopedLocation
      ? supabase
          .from("reports")
          .select("*", { count: "exact", head: true })
          .eq("location_id", scopedLocation)
          .eq("status", "submitted")
      : supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "submitted"),
    scopedLocation
      ? supabase
          .from("attendance_logs")
          .select("*", { count: "exact", head: true })
          .eq("date", new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }))
          .eq("location_id", scopedLocation)
      : supabase
          .from("attendance_logs")
          .select("*", { count: "exact", head: true })
          .eq("date", new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })),
    scopedLocation
      ? supabase
          .from("attendance_logs")
          .select("*", { count: "exact", head: true })
          .eq("date", new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }))
          .eq("status", "late")
          .eq("location_id", scopedLocation)
      : supabase
          .from("attendance_logs")
          .select("*", { count: "exact", head: true })
          .eq("date", new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }))
          .eq("status", "late"),
    supabase
      .from("attendance_logs")
      .select("*")
      .eq("user_id", userId)
      .eq("date", new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }))
      .maybeSingle(),
    isEmployee
      ? supabase.from("leave_requests").select("*", { count: "exact", head: true }).eq("user_id", userId).eq("status", "pending")
      : { count: 0 },
    session.user.role === "hr" || session.user.role === "manager"
      ? supabase.from("approval_requests").select("*", { count: "exact", head: true }).eq("status", "pending")
      : { count: 0 },
  ]);

  return {
    locations: locationsRes.count ?? 0,
    clients: clientsRes.count ?? 0,
    employees: employeesRes.count ?? 0,
    tasks: activeTasksRes.count ?? 0,
    overdueTasks: overdueTasksRes.count ?? 0,
    pendingReports: pendingReportsRes.count ?? 0,
    attendanceToday: attendanceTodayRes.count ?? 0,
    lateToday: lateTodayRes.count ?? 0,
    todayAttendance: todayLogRes.data || null,
    pendingLeaves: pendingLeavesRes.count ?? 0,
    pendingApprovals: pendingApprovalsRes.count ?? 0,
  };
}

export async function getRecentActivity(limit = 8) {
  const supabase = createAdminClient();
  const session = await requireSession();
  
  const isClient = session.user.role === "client";
  const userId = session.user.id;

  if (!isClient) {
    requirePermission(session.user.role, "dashboard:analytics");
  }

  const scopedLocation = getScopedLocationId(session.user);

  let query = supabase
    .from("audit_logs")
    .select(`
      *,
      users (full_name)
    `)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (isClient) {
    query = query.eq("user_id", userId);
  } else if (session.user.role === "employee") {
    // Employees see their own activity
    query = query.eq("user_id", userId);
  } else if (scopedLocation) {
    query = query.or(`entity_type.eq.attendance,entity_type.eq.task,entity_type.eq.report`);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching recent activity:", error);
    return [];
  }

  type AuditLogRow = {
    id: string;
    action: string;
    entity_type: string;
    created_at: string;
    users?: { full_name?: string | null } | null;
  };

  return ((data ?? []) as AuditLogRow[]).map((log) => ({
    id: log.id,
    action: `${String(log.action).charAt(0).toUpperCase()}${String(log.action).slice(1)} ${log.entity_type}`,
    description: `${log.users?.full_name || "System"} performed ${log.action} on ${log.entity_type}`,
    time: formatTimeAgo(new Date(log.created_at)),
    type: getLogType(log.action),
  }));
}


function getLogType(action: string): "info" | "success" | "warning" {
  if (["create", "submit", "approve", "attendance_check_in"].includes(action)) return "success";
  if (["delete", "reject", "attendance_absent"].includes(action)) return "warning";
  return "info";
}

function formatTimeAgo(date: Date) {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
}

