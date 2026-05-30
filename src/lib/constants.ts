// ============================================
// Application Constants
// ============================================

export const APP_NAME = "Workved Portal";
export const APP_SHORT_NAME = "Workved ERP";
export const APP_DESCRIPTION = "Enterprise Resource Planning & CRM for Workved Portal";

export const ITEMS_PER_PAGE = 20;

export const REPORT_TYPES = [
  { value: "work_report", label: "Work Report" },
  { value: "facility_audit", label: "Facility Audit" },
  { value: "inventory_check", label: "Inventory Check" },
  { value: "community_incident", label: "Community Incident" },
] as const;

export const TASK_PRIORITIES = [
  { value: "low", label: "Low", color: "bg-slate-500" },
  { value: "medium", label: "Medium", color: "bg-blue-500" },
  { value: "high", label: "High", color: "bg-amber-500" },
  { value: "urgent", label: "Urgent", color: "bg-red-500" },
] as const;

export const TASK_STATUSES = [
  { value: "pending", label: "Pending", color: "bg-slate-500" },
  { value: "in_progress", label: "In Progress", color: "bg-blue-500" },
  { value: "completed", label: "Completed", color: "bg-emerald-500" },
  { value: "reviewed", label: "Reviewed", color: "bg-indigo-500" },
  { value: "rejected", label: "Rejected", color: "bg-rose-500" },
  { value: "cancelled", label: "Cancelled", color: "bg-red-500" },
] as const;

export const ATTENDANCE_STATUSES = [
  { value: "present", label: "Present" },
  { value: "late", label: "Late" },
  { value: "half_day", label: "Half Day" },
  { value: "absent", label: "Absent" },
  { value: "leave", label: "Leave (Legacy)" },
] as const;

export const NOTIFICATION_TYPES = [
  { value: "task_assigned", label: "Task Assigned" },
  { value: "report_reminder", label: "Report Reminder" },
  { value: "attendance_reminder", label: "Attendance Reminder" },
  { value: "overdue_task_alert", label: "Overdue Task Alert" },
  { value: "approval_notice", label: "Approval Notice" },
  { value: "rejection_notice", label: "Rejection Notice" },
  { value: "info", label: "Information" },
] as const;
