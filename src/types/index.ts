// ============================================
// Workved Spaces ERP/CRM - Core Type Definitions
// ============================================

export type UserRole =
  | "main_admin"
  | "director"
  | "manager"
  | "hr"
  | "community_manager"
  | "employee"
  | "client";

export type AttendanceStatus = "present" | "late" | "half_day" | "absent" | "leave";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus =
  | "pending"
  | "awaiting_approval"
  | "in_progress"
  | "completed"
  | "reviewed"
  | "rejected"
  | "cancelled";
export type ReportType = "work_report" | "morning" | "midday" | "end_of_day" | "facility_audit" | "inventory_check" | "community_incident" | "compliance_report";
export type ReportStatus = "draft" | "submitted" | "reviewed" | "approved" | "rejected";
export type NotificationType =
  | "task_assigned"
  | "report_reminder"
  | "attendance_reminder"
  | "overdue_task_alert"
  | "approval_notice"
  | "rejection_notice"
  | "warning"
  | "info";

export const ROLE_LABELS: Record<UserRole, string> = {
  main_admin: "Main Admin",
  director: "Director",
  manager: "Manager",
  hr: "HR",
  community_manager: "Community Manager",
  employee: "Employee",
  client: "Client",
};

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  main_admin: 100,
  director: 6,
  manager: 5,
  hr: 4,
  community_manager: 3,
  employee: 2,
  client: 1,
};

export type Permission =
  | "users:read"
  | "users:create"
  | "users:update"
  | "users:delete"
  | "locations:read"
  | "locations:create"
  | "locations:update"
  | "locations:delete"
  | "clients:read"
  | "clients:create"
  | "clients:update"
  | "clients:delete"
  | "employees:read"
  | "employees:create"
  | "employees:update"
  | "employees:delete"
  | "tasks:read"
  | "tasks:view"
  | "tasks:create"
  | "tasks:update"
  | "tasks:delete"
  | "tasks:self"
  | "tasks:approve"
  | "reports:read"
  | "reports:create"
  | "reports:update"
  | "attendance:read"
  | "attendance:create"
  | "attendance:update"
  | "audit:read"
  | "settings:read"
  | "settings:update"
  | "dashboard:analytics"
  | "assets:read"
  | "assets:create"
  | "assets:update"
  | "assets:delete"
  | "notifications:read"
  | "notifications:update"
  // Phase 4: Extended permissions
  | "payments:read"
  | "payments:view"
  | "payments:create"
  | "payments:update"
  | "payments:edit"
  | "payments:delete"
  | "payments:approve"
  | "payments:export"
  | "invoices:read"
  | "invoices:view"
  | "invoices:create"
  | "invoices:update"
  | "invoices:edit"
  | "invoices:delete"
  | "invoices:export"
  | "approvals:read"
  | "approvals:view"
  | "approvals:create"
  | "approvals:approve"
  | "approvals:assign"
  | "leaves:read"
  | "leaves:view"
  | "leaves:create"
  | "leaves:approve"
  | "leaves:export"
  | "hr:read"
  | "hr:view"
  | "hr:create"
  | "hr:update"
  | "hr:edit"
  | "hr:delete"
  | "hr:export"
  | "departments:read"
  | "departments:view"
  | "departments:create"
  | "departments:update"
  | "departments:delete"
  | "employee_profiles:read"
  | "employee_profiles:view"
  | "employee_profiles:create"
  | "employee_profiles:update"
  | "employee_documents:read"
  | "employee_documents:view"
  | "employee_documents:create"
  | "employee_documents:update"
  | "employee_documents:approve"
  | "attendance:view"
  | "attendance:approve"
  | "attendance:export"
  | "attendance:assign"
  | "security:read"
  | "security:export"
  // Phase 5: Enterprise Operations
  | "communications:read"
  | "communications:view"
  | "communications:create"
  | "communications:update"
  | "communications:delete"
  | "communications:pin"
  | "escalations:read"
  | "escalations:view"
  | "escalations:create"
  | "escalations:update"
  | "escalations:resolve"
  | "payroll:read"
  | "payroll:view"
  | "payroll:create"
  | "payroll:update"
  | "payroll:approve"
  | "payroll:export"
  | "performance:read"
  | "performance:view"
  | "performance:create"
  | "performance:update"
  | "performance:finalize"
  | "analytics:read"
  | "analytics:view"
  | "analytics:export"
  | "leave_balances:read"
  | "leave_balances:view"
  | "leave_balances:create"
  | "leave_balances:update"
  // Phase 7: AI Voice Assistant
  | "voice_assistant:access"
  | "voice_assistant:view_history"
  | "voice_assistant:execute_actions"
  | "voice_assistant:admin"
  // Phase 8: WhatsApp, Leave Accrual, and Occupancy Forecasting
  | "whatsapp_logs:read"
  | "whatsapp_logs:view"
  | "leave_accrual:read"
  | "leave_accrual:view"
  | "leave_accrual:execute"
  | "occupancy_forecast:read"
  | "occupancy_forecast:view"
  // Phase 9: API Keys Management
  | "api_keys:read"
  | "api_keys:create"
  | "api_keys:delete"
  // YOCC Integration
  | "yocc:read"
  | "yocc:view"
  | "yocc:create"
  | "yocc:update"
  | "yocc:delete";

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  main_admin: [
    "users:read", "users:create", "users:update", "users:delete",
    "users:create", "users:update",
    "locations:read", "locations:create", "locations:update", "locations:delete",
    "clients:read", "clients:create", "clients:update", "clients:delete",
    "employees:read", "employees:create", "employees:update", "employees:delete",
    "tasks:read", "tasks:view", "tasks:create", "tasks:update", "tasks:delete", "tasks:approve",
    "reports:read", "reports:create", "reports:update",
    "attendance:read", "attendance:create", "attendance:update",
    "audit:read", "settings:read", "settings:update", "dashboard:analytics",
    "assets:read", "assets:create", "assets:update", "assets:delete",
    "notifications:read", "notifications:update",
    // Phase 4
    "payments:read", "payments:view", "payments:create", "payments:update", "payments:edit", "payments:delete", "payments:approve", "payments:export",
    "invoices:read", "invoices:view", "invoices:create", "invoices:update", "invoices:edit", "invoices:delete", "invoices:export",
    "approvals:read", "approvals:view", "approvals:create", "approvals:approve", "approvals:assign",
    "leaves:read", "leaves:view", "leaves:create", "leaves:approve", "leaves:export",
    "hr:read", "hr:view", "hr:create", "hr:update", "hr:edit", "hr:delete", "hr:export",
    "departments:read", "departments:view", "departments:create", "departments:update", "departments:delete",
    "employee_profiles:read", "employee_profiles:view", "employee_profiles:create", "employee_profiles:update",
    "employee_documents:read", "employee_documents:view", "employee_documents:create", "employee_documents:update", "employee_documents:approve",
    "attendance:view", "attendance:approve", "attendance:export", "attendance:assign",
    "security:read", "security:export",
    // Phase 5
    "communications:read", "communications:view", "communications:create", "communications:update", "communications:delete", "communications:pin",
    "escalations:read", "escalations:view", "escalations:create", "escalations:update", "escalations:resolve",
    "payroll:read", "payroll:view", "payroll:create", "payroll:update", "payroll:approve", "payroll:export",
    "performance:read", "performance:view", "performance:create", "performance:update", "performance:finalize",
    "analytics:read", "analytics:view", "analytics:export",
    "leave_balances:read", "leave_balances:view", "leave_balances:create", "leave_balances:update",
    // Phase 7 — main_admin does NOT get voice assistant operational access
    // Phase 8
    "whatsapp_logs:read", "whatsapp_logs:view",
    "leave_accrual:read", "leave_accrual:view", "leave_accrual:execute",
    "occupancy_forecast:read", "occupancy_forecast:view",
    // Phase 9
    "api_keys:read", "api_keys:create", "api_keys:delete",
    // YOCC Integration
    "yocc:read", "yocc:view", "yocc:create", "yocc:update", "yocc:delete",
  ],
  director: [
    "users:read", "users:create", "users:update",
    "users:create", "users:update",
    "locations:read", "locations:create", "locations:update",
    "clients:read", "clients:create", "clients:update",
    "employees:read", "employees:create", "employees:update",
    "tasks:read", "tasks:view", "tasks:create", "tasks:update", "tasks:delete", "tasks:approve",
    "reports:read", "reports:create", "reports:update",
    "attendance:read", "attendance:create", "attendance:update",
    "audit:read", "settings:read", "dashboard:analytics",
    "assets:read", "assets:create", "assets:update", "assets:delete",
    "notifications:read", "notifications:update",
    // Phase 4
    "payments:read", "payments:view", "payments:create", "payments:update", "payments:edit", "payments:approve", "payments:export",
    "invoices:read", "invoices:view", "invoices:create", "invoices:update", "invoices:export",
    "approvals:read", "approvals:view", "approvals:create", "approvals:approve", "approvals:assign",
    "leaves:read", "leaves:view", "leaves:approve", "leaves:export",
    "hr:read", "hr:view", "hr:create", "hr:update", "hr:edit", "hr:export",
    "departments:read", "departments:view", "departments:create", "departments:update",
    "employee_profiles:read", "employee_profiles:view", "employee_profiles:create", "employee_profiles:update",
    "employee_documents:read", "employee_documents:view", "employee_documents:create", "employee_documents:update", "employee_documents:approve",
    "attendance:view", "attendance:approve", "attendance:export", "attendance:assign",
    "security:read", "security:export",
    // Phase 5
    "communications:read", "communications:view", "communications:create", "communications:update", "communications:delete", "communications:pin",
    "escalations:read", "escalations:view", "escalations:create", "escalations:update", "escalations:resolve",
    "payroll:read", "payroll:view", "payroll:create", "payroll:update", "payroll:approve", "payroll:export",
    "performance:read", "performance:view", "performance:create", "performance:update", "performance:finalize",
    "analytics:read", "analytics:view", "analytics:export",
    "leave_balances:read", "leave_balances:view", "leave_balances:create", "leave_balances:update",
    // Phase 7
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions", "voice_assistant:admin",
    // Phase 8
    "whatsapp_logs:read", "whatsapp_logs:view",
    "leave_accrual:read", "leave_accrual:view", "leave_accrual:execute",
    "occupancy_forecast:read", "occupancy_forecast:view",
    // Phase 9
    "api_keys:read", "api_keys:create", "api_keys:delete",
  ],
  manager: [
    "users:read",
    "users:create", "users:update",
    "locations:read", "locations:create", "locations:update",
    "clients:read", "clients:create", "clients:update", "clients:delete",
    "employees:read", "employees:create", "employees:update",
    "tasks:read", "tasks:view", "tasks:create", "tasks:update", "tasks:delete", "tasks:approve",
    "reports:read",
    "attendance:read", "attendance:create", "attendance:update",
    "settings:read", "dashboard:analytics",
    "assets:read", "assets:create", "assets:update",
    "notifications:read", "notifications:update",
    // Phase 4 — Manager is superior to HR
    "payments:read", "payments:view", "payments:create", "payments:update", "payments:edit", "payments:approve", "payments:export",
    "invoices:read", "invoices:view", "invoices:create", "invoices:update", "invoices:export",
    "approvals:read", "approvals:view", "approvals:create", "approvals:approve", "approvals:assign",
    "leaves:read", "leaves:view", "leaves:approve", "leaves:export",
    "hr:read", "hr:view", "hr:create", "hr:update", "hr:edit",
    "departments:read", "departments:view", "departments:create", "departments:update",
    "employee_profiles:read", "employee_profiles:view", "employee_profiles:create", "employee_profiles:update",
    "employee_documents:read", "employee_documents:view", "employee_documents:create", "employee_documents:update", "employee_documents:approve",
    "attendance:view", "attendance:approve", "attendance:export", "attendance:assign",
    "security:read",
    // Phase 5
    "communications:read", "communications:view", "communications:create", "communications:update", "communications:pin",
    "escalations:read", "escalations:view", "escalations:create", "escalations:update", "escalations:resolve",
    "payroll:read", "payroll:view", "payroll:create", "payroll:update", "payroll:approve", "payroll:export",
    "performance:read", "performance:view", "performance:create", "performance:update", "performance:finalize",
    "analytics:read", "analytics:view", "analytics:export",
    "leave_balances:read", "leave_balances:view", "leave_balances:create", "leave_balances:update",
    // Phase 7
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions", "voice_assistant:admin",
    // Phase 8
    "whatsapp_logs:read", "whatsapp_logs:view",
    "leave_accrual:read", "leave_accrual:view", "leave_accrual:execute",
  ],
  hr: [
    "locations:read",
    "employees:read", "employees:create", "employees:update",
    "attendance:read", "attendance:create", "attendance:update",
    "reports:read", "reports:create",
    "tasks:read", "tasks:view", "tasks:self", "tasks:create", "tasks:update", "tasks:approve",
    "users:read",
    "users:create", "users:update",
    "settings:read",
    "dashboard:analytics",
    "notifications:read", "notifications:update",
    // Phase 4 — HR has employee management but no payment approval
    "leaves:read", "leaves:view", "leaves:create", "leaves:approve",
    "hr:read", "hr:view", "hr:create", "hr:update", "hr:edit",
    "departments:read", "departments:view",
    "employee_profiles:read", "employee_profiles:view", "employee_profiles:create", "employee_profiles:update",
    "employee_documents:read", "employee_documents:view", "employee_documents:create", "employee_documents:update", "employee_documents:approve",
    "attendance:view", "attendance:approve", "attendance:export",
    "approvals:read", "approvals:view", "approvals:create", "approvals:approve",
    // Phase 5
    "communications:read", "communications:view", "communications:create", "communications:update",
    "escalations:read", "escalations:view", "escalations:create", "escalations:update", "escalations:resolve",
    "payroll:read", "payroll:view", "payroll:create", "payroll:update", "payroll:approve", "payroll:export",
    "performance:read", "performance:view", "performance:create", "performance:update", "performance:finalize",
    "analytics:read", "analytics:view",
    "leave_balances:read", "leave_balances:view", "leave_balances:create", "leave_balances:update",
    // Phase 7
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions",
    // Phase 8
    "whatsapp_logs:read", "whatsapp_logs:view",
    "leave_accrual:read", "leave_accrual:view", "leave_accrual:execute",
  ],
  community_manager: [
    "locations:read",
    "clients:read", "clients:create", "clients:update",
    "tasks:read", "tasks:view", "tasks:create",
    "tasks:update",
    "reports:read", "reports:create", "reports:update",
    "attendance:read", "attendance:create", "attendance:update",
    "dashboard:analytics",
    "settings:read",
    "assets:read", "assets:update",
    "notifications:read", "notifications:update",
    // Phase 4
    "payments:read", "payments:view",
    "invoices:read", "invoices:view",
    "leaves:read", "leaves:view", "leaves:create",
    "approvals:read", "approvals:view", "approvals:create",
    "employee_profiles:read", "employee_profiles:view",
    "employee_documents:read", "employee_documents:view",
    // Phase 5
    "communications:read", "communications:view", "communications:create",
    "escalations:read", "escalations:view",
    "analytics:read", "analytics:view",
    "leave_balances:read", "leave_balances:view",
    // Phase 7
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions",
  ],
  employee: [
    "tasks:read", "tasks:view",
    "tasks:create",
    "tasks:update",
    "tasks:self",
    "reports:read", "reports:create",
    "attendance:read", "attendance:create", "attendance:update",
    "locations:read",
    "settings:read",
    "dashboard:analytics",
    "notifications:read", "notifications:update",
    // Phase 4
    "leaves:read", "leaves:view", "leaves:create",
    "approvals:read", "approvals:view", "approvals:create",
    "employee_profiles:read", "employee_profiles:view",
    "employee_documents:read", "employee_documents:view", "employee_documents:create",
    // Phase 5
    "communications:read", "communications:view", "communications:create",
    "escalations:read", "escalations:view",
    "performance:read", "performance:view",
    "analytics:read", "analytics:view",
    "leave_balances:read", "leave_balances:view",
    // Phase 7
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions",
  ],
  client: [
    "settings:read",
    "notifications:read",
    // Phase 4 — Client can view own payments, upload receipts
    "payments:read", "payments:view", "payments:create",
    "invoices:read", "invoices:view",
    // Phase 5
    "communications:read", "communications:view",
  ],
};

// Database entity types
export interface DbUser {
  id: string;
  email: string;
  full_name: string;
  phone?: string | null;
  avatar_url?: string | null;
  role: UserRole;
  is_active: boolean;
  location_id?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  force_password_reset?: boolean;
  employee_profiles?: any;
}

export interface DbLocation {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone?: string | null;
  email?: string | null;
  capacity?: number | null;
  occupied_seats?: number;
  is_active: boolean;
  gmaps_url?: string | null;
  lat?: number | null;
  lng?: number | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface DbClient {
  id: string;
  user_id: string;
  company_name?: string | null;
  location_id: string;
  plan_type?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface DbEmployee {
  id: string;
  user_id: string;
  department?: string | null;
  designation?: string | null;
  location_id: string;
  join_date?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface DbTask {
  id: string;
  title: string;
  description?: string | null;
  assigned_to?: string | null;
  assigned_by: string;
  location_id?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date?: string | null;
  completed_at?: string | null;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  rejected_reason?: string | null;
  assignment_mode?: "single" | "multi" | "location";
  progress_percent?: number | null;
  created_at: string;
  updated_at: string;
}

export interface DbReport {
  id: string;
  user_id: string;
  location_id: string;
  report_type: ReportType;
  content: string;
  status: ReportStatus;
  submitted_at?: string | null;
  reviewed_by?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  rejected_by?: string | null;
  rejected_at?: string | null;
  rejection_reason?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbAsset {
  id: string;
  name: string;
  category: string;
  serial_number?: string | null;
  location_id: string;
  status: "active" | "maintenance" | "broken" | "retired";
  purchase_date?: string | null;
  purchase_cost?: number | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export interface DbAttendanceLog {
  id: string;
  user_id: string;
  location_id: string;
  check_in?: string | null;
  check_out?: string | null;
  status: AttendanceStatus;
  notes?: string | null;
  check_in_latitude?: number | null;
  check_in_longitude?: number | null;
  check_out_latitude?: number | null;
  check_out_longitude?: number | null;
  date: string;
  verified: boolean;
  approval_request_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbAttendanceSession {
  id: string;
  user_id: string;
  location_id: string;
  attendance_log_id?: string | null;
  check_in_time: string;
  check_out_time?: string | null;
  check_in_latitude?: number | null;
  check_in_longitude?: number | null;
  check_out_latitude?: number | null;
  check_out_longitude?: number | null;
  notes?: string | null;
  status: "checked_in" | "checked_out" | "no_show";
  created_at: string;
  updated_at: string;
}

export interface DbAttendanceStatusLog {
  id: string;
  attendance_log_id: string;
  old_status?: AttendanceStatus | null;
  new_status: AttendanceStatus;
  changed_by: string;
  change_reason?: string | null;
  created_at: string;
}

export interface DbTaskAssignment {
  id: string;
  task_id: string;
  user_id?: string | null;
  role?: UserRole | null;
  location_id?: string | null;
  assigned_by: string;
  assignment_type: "user" | "role" | "location";
  created_at: string;
}

export interface DbTaskComment {
  id: string;
  task_id: string;
  user_id: string;
  comment: string;
  created_at: string;
}

export interface DbTaskAttachment {
  id: string;
  task_id: string;
  file_path: string;
  file_url: string;
  file_name: string;
  mime_type?: string | null;
  file_size?: number | null;
  uploaded_by: string;
  created_at: string;
}

export interface DbTaskActivityLog {
  id: string;
  task_id: string;
  user_id: string;
  action: string;
  details?: Record<string, unknown> | null;
  created_at: string;
}

export interface DbReportEntry {
  id: string;
  report_id: string;
  completed_work?: string | null;
  pending_work?: string | null;
  blockers?: string | null;
  employee_updates?: string | null;
  location_updates?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbReportAttachment {
  id: string;
  report_id: string;
  file_path: string;
  file_url: string;
  file_name: string;
  mime_type?: string | null;
  file_size?: number | null;
  uploaded_by: string;
  created_at: string;
}

export interface DbReportReview {
  id: string;
  report_id: string;
  reviewer_id: string;
  action: "approved" | "rejected" | "reviewed";
  reason?: string | null;
  created_at: string;
}

export interface DbNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: NotificationType;
  is_read: boolean;
  action_url?: string | null;
  entity_type?: "task" | "report" | "attendance" | "location" | "user" | "system" | null;
  entity_id?: string | null;
  created_at: string;
  read_at?: string | null;
}

export interface DbAuditLog {
  id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}

// Navigation types
export interface NavItem {
  title: string;
  href: string;
  icon: string;
  permission?: Permission;
  children?: NavItem[];
  badge?: string;
}

// ============================================
// Phase 4: Enterprise Entity Types
// ============================================

// Payment types
export type PaymentMethod = "cash" | "bank_transfer" | "upi" | "card" | "cheque" | "other";
export type PaymentStatus = "pending" | "verified" | "rejected" | "overdue";
export type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "cancelled" | "void";

export interface DbClientPayment {
  id: string;
  client_id: string;
  user_id: string;
  amount: number;
  currency: string;
  payment_date: string;
  due_date?: string | null;
  payment_method?: PaymentMethod | null;
  reference_number?: string | null;
  description?: string | null;
  status: PaymentStatus;
  verified_by?: string | null;
  verified_at?: string | null;
  rejection_reason?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbPaymentReceipt {
  id: string;
  payment_id: string;
  file_path: string;
  file_url: string;
  file_name: string;
  mime_type?: string | null;
  file_size?: number | null;
  uploaded_by: string;
  created_at: string;
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface DbInvoice {
  id: string;
  client_id: string;
  user_id: string;
  invoice_number: string;
  amount: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  status: InvoiceStatus;
  period_start?: string | null;
  period_end?: string | null;
  description?: string | null;
  line_items: InvoiceLineItem[];
  payment_id?: string | null;
  notes?: string | null;
  template_style?: "classic" | "modern";
  created_by?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbPaymentVerification {
  id: string;
  payment_id: string;
  verifier_id: string;
  action: "approved" | "rejected" | "pending_review";
  reason?: string | null;
  created_at: string;
}

// Employee management types
export type EmployeeGender = "male" | "female" | "other" | "prefer_not_to_say";
export type EmploymentType = "full_time" | "part_time" | "contract" | "intern" | "freelance";
export type EmployeeStatus = "onboarding" | "active" | "on_leave" | "suspended" | "offboarding" | "terminated" | "resigned";
export type DocumentType = "id_proof" | "address_proof" | "offer_letter" | "experience_letter" | "payslip" | "contract" | "nda" | "policy_acknowledgement" | "certificate" | "other";

export interface DbEmployeeProfile {
  id: string;
  user_id: string;
  employee_id?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  date_of_birth?: string | null;
  gender?: EmployeeGender | null;
  blood_group?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  bank_name?: string | null;
  bank_account_number?: string | null;
  ifsc_code?: string | null;
  pan_number?: string | null;
  aadhar_number?: string | null;
  reporting_manager_id?: string | null;
  probation_end_date?: string | null;
  notice_period_days: number;
  employment_type?: EmploymentType | null;
  salary?: number | null;
  bonus_structure?: string | null;
  pf_number?: string | null;
  incentive_eligibility?: boolean | null;
  status: EmployeeStatus;
  created_at: string;
  updated_at: string;
}

export interface DbEmployeeDocument {
  id: string;
  user_id: string;
  document_type: DocumentType;
  title: string;
  file_path: string;
  file_url: string;
  file_name: string;
  mime_type?: string | null;
  file_size?: number | null;
  uploaded_by: string;
  is_verified: boolean;
  verified_by?: string | null;
  verified_at?: string | null;
  expiry_date?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbDepartment {
  id: string;
  name: string;
  description?: string | null;
  head_user_id?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbEmployeeStatusHistory {
  id: string;
  user_id: string;
  old_status?: string | null;
  new_status: string;
  changed_by: string;
  reason?: string | null;
  effective_date: string;
  created_at: string;
}

// Attendance permission types
export interface DbAttendancePermission {
  id: string;
  role: UserRole;
  can_check_in: boolean;
  can_check_out: boolean;
  can_view_own: boolean;
  can_view_team: boolean;
  can_view_location: boolean;
  can_view_all: boolean;
  can_edit: boolean;
  can_export: boolean;
  can_correct: boolean;
  created_at: string;
}

export interface DbAttendanceReview {
  id: string;
  attendance_log_id: string;
  reviewer_id: string;
  action: "approved" | "rejected" | "corrected";
  old_status?: string | null;
  new_status?: string | null;
  reason?: string | null;
  created_at: string;
}

export type AttendanceFlagType = "late" | "early_leave" | "no_checkout" | "suspicious_location" | "overtime" | "consecutive_absence";
export type FlagSeverity = "low" | "medium" | "high" | "critical";

export interface DbAttendanceFlag {
  id: string;
  attendance_log_id: string;
  user_id: string;
  flag_type: AttendanceFlagType;
  severity: FlagSeverity;
  description?: string | null;
  resolved: boolean;
  resolved_by?: string | null;
  resolved_at?: string | null;
  created_at: string;
}

// Approval workflow types
export type WorkflowType = "payment_verification" | "employee_update" | "attendance_correction" | "leave_approval" | "document_approval" | "task_completion" | "role_change" | "general";
export type ApprovalStatus = "pending" | "in_review" | "approved" | "rejected" | "escalated" | "cancelled";
export type ApprovalAction = "submitted" | "approved" | "rejected" | "escalated" | "commented" | "cancelled";

export interface DbApprovalRequest {
  id: string;
  workflow_type: WorkflowType;
  entity_type: string;
  entity_id: string;
  requester_id: string;
  current_step: number;
  total_steps: number;
  status: ApprovalStatus;
  title: string;
  description?: string | null;
  metadata: Record<string, unknown>;
  final_approver_id?: string | null;
  final_approved_at?: string | null;
  expires_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbApprovalStep {
  id: string;
  approval_request_id: string;
  step_number: number;
  approver_role?: string | null;
  approver_id?: string | null;
  status: "pending" | "approved" | "rejected" | "skipped";
  action_at?: string | null;
  comments?: string | null;
  created_at: string;
}

export interface DbApprovalLog {
  id: string;
  approval_request_id: string;
  step_id?: string | null;
  user_id: string;
  action: ApprovalAction;
  comments?: string | null;
  created_at: string;
}

// Leave management types
export type LeaveType = "casual" | "sick" | "earned" | "unpaid" | "maternity" | "paternity" | "bereavement" | "compensatory" | "other" | "paid";
export type LeaveStatus = "pending" | "hr_approved" | "manager_approved" | "approved" | "rejected" | "cancelled";

export interface DbLeaveRequest {
  id: string;
  user_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: LeaveStatus;
  hr_reviewed_by?: string | null;
  hr_reviewed_at?: string | null;
  manager_reviewed_by?: string | null;
  manager_reviewed_at?: string | null;
  rejection_reason?: string | null;
  approval_request_id?: string | null;
  created_at: string;
  updated_at: string;
}

// HR operations types
export type HRNoteType = "general" | "performance" | "conduct" | "appreciation" | "coaching" | "meeting" | "exit";
export type WarningType = "verbal" | "written" | "final" | "pip";

export interface DbHRNote {
  id: string;
  user_id: string;
  author_id: string;
  note_type: HRNoteType;
  title: string;
  content: string;
  is_confidential: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbEmployeeWarning {
  id: string;
  user_id: string;
  issued_by: string;
  warning_type: WarningType;
  reason: string;
  description?: string | null;
  acknowledgement_required: boolean;
  acknowledged_at?: string | null;
  expires_at?: string | null;
  approval_request_id?: string | null;
  created_at: string;
  updated_at: string;
}

// Security types
export type SecurityEventType = "login" | "logout" | "failed_login" | "permission_denied" | "role_changed" | "password_changed" | "account_locked" | "suspicious_activity" | "data_export" | "bulk_operation";
export type SecuritySeverity = "info" | "low" | "medium" | "high" | "critical";

export interface DbSecurityEvent {
  id: string;
  user_id?: string | null;
  event_type: SecurityEventType;
  severity: SecuritySeverity;
  description?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DbRoleChangeHistory {
  id: string;
  user_id: string;
  changed_by: string;
  old_role: string;
  new_role: string;
  reason?: string | null;
  created_at: string;
}

// Permission table types (DB-backed)
export interface DbPermission {
  id: string;
  module: string;
  action: string;
  description?: string | null;
  is_active: boolean;
  created_at: string;
}

export interface DbRolePermission {
  id: string;
  role: UserRole;
  permission_id: string;
  granted_by?: string | null;
  created_at: string;
}

export interface DbUserPermission {
  id: string;
  user_id: string;
  permission_id: string;
  granted: boolean;
  granted_by?: string | null;
  expires_at?: string | null;
  created_at: string;
}

export interface DbModuleAccessLog {
  id: string;
  user_id: string;
  module: string;
  action: string;
  entity_id?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at: string;
}
