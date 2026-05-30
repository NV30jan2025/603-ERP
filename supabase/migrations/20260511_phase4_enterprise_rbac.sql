-- ==========================================================
-- Phase 4: Enterprise RBAC, Payments, HR, Approvals
-- ==========================================================

-- ================================
-- 1. PERMISSION SYSTEM TABLES
-- ================================

-- Granular permission definitions
create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  module text not null,
  action text not null check (action in ('view', 'create', 'edit', 'delete', 'approve', 'assign', 'export')),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(module, action)
);

-- Role-to-permission mapping (DB-backed, scalable)
create table if not exists public.role_permissions (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('main_admin', 'director', 'manager', 'hr', 'community_manager', 'employee', 'client')),
  permission_id uuid not null references public.permissions(id) on delete cascade,
  granted_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(role, permission_id)
);

-- Per-user permission overrides
create table if not exists public.user_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  granted boolean not null default true,
  granted_by uuid references public.users(id) on delete set null,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id, permission_id)
);

-- Module access logging
create table if not exists public.module_access_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  module text not null,
  action text not null,
  entity_id uuid,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_module_access_logs_user on public.module_access_logs(user_id, created_at desc);
create index if not exists idx_module_access_logs_module on public.module_access_logs(module, created_at desc);

-- ================================
-- 2. CLIENT PAYMENT TABLES
-- ================================

create table if not exists public.client_payments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  amount numeric(12,2) not null,
  currency text not null default 'INR',
  payment_date date not null default current_date,
  due_date date,
  payment_method text check (payment_method in ('cash', 'bank_transfer', 'upi', 'card', 'cheque', 'other')),
  reference_number text,
  description text,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected', 'overdue')),
  verified_by uuid references public.users(id) on delete set null,
  verified_at timestamptz,
  rejection_reason text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_receipts (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.client_payments(id) on delete cascade,
  file_path text not null,
  file_url text not null,
  file_name text not null,
  mime_type text,
  file_size bigint,
  uploaded_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  invoice_number text not null unique,
  amount numeric(12,2) not null,
  tax_amount numeric(12,2) default 0,
  total_amount numeric(12,2) not null,
  currency text not null default 'INR',
  issue_date date not null default current_date,
  due_date date not null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'overdue', 'cancelled', 'void')),
  description text,
  line_items jsonb default '[]'::jsonb,
  payment_id uuid references public.client_payments(id) on delete set null,
  notes text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_verifications (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.client_payments(id) on delete cascade,
  verifier_id uuid not null references public.users(id) on delete restrict,
  action text not null check (action in ('approved', 'rejected', 'pending_review')),
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_client_payments_client on public.client_payments(client_id, created_at desc);
create index if not exists idx_client_payments_status on public.client_payments(status);
create index if not exists idx_client_payments_user on public.client_payments(user_id);
create index if not exists idx_payment_receipts_payment on public.payment_receipts(payment_id);
create index if not exists idx_invoices_client on public.invoices(client_id, created_at desc);
create index if not exists idx_invoices_status on public.invoices(status);
create index if not exists idx_payment_verifications_payment on public.payment_verifications(payment_id, created_at desc);

-- ================================
-- 3. EMPLOYEE MANAGEMENT TABLES
-- ================================

-- Extended employee profiles
create table if not exists public.employee_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  employee_id uuid references public.employees(id) on delete set null,
  emergency_contact_name text,
  emergency_contact_phone text,
  date_of_birth date,
  gender text check (gender in ('male', 'female', 'other', 'prefer_not_to_say')),
  blood_group text,
  address text,
  city text,
  state text,
  pincode text,
  bank_name text,
  bank_account_number text,
  ifsc_code text,
  pan_number text,
  aadhar_number text,
  reporting_manager_id uuid references public.users(id) on delete set null,
  probation_end_date date,
  notice_period_days integer default 30,
  employment_type text check (employment_type in ('full_time', 'part_time', 'contract', 'intern', 'freelance')),
  salary numeric(12,2),
  status text not null default 'active' check (status in ('onboarding', 'active', 'on_leave', 'suspended', 'offboarding', 'terminated', 'resigned')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Employee documents
create table if not exists public.employee_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  document_type text not null check (document_type in ('id_proof', 'address_proof', 'offer_letter', 'experience_letter', 'payslip', 'contract', 'nda', 'policy_acknowledgement', 'certificate', 'other')),
  title text not null,
  file_path text not null,
  file_url text not null,
  file_name text not null,
  mime_type text,
  file_size bigint,
  uploaded_by uuid not null references public.users(id) on delete restrict,
  is_verified boolean default false,
  verified_by uuid references public.users(id) on delete set null,
  verified_at timestamptz,
  expiry_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Department management
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  head_user_id uuid references public.users(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Employee status history
create table if not exists public.employee_status_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  old_status text,
  new_status text not null,
  changed_by uuid not null references public.users(id) on delete restrict,
  reason text,
  effective_date date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists idx_employee_profiles_user on public.employee_profiles(user_id);
create index if not exists idx_employee_profiles_manager on public.employee_profiles(reporting_manager_id);
create index if not exists idx_employee_documents_user on public.employee_documents(user_id, created_at desc);
create index if not exists idx_employee_status_history_user on public.employee_status_history(user_id, created_at desc);

-- ================================
-- 4. ATTENDANCE PERMISSION TABLES
-- ================================

-- Attendance permission rules
create table if not exists public.attendance_permissions (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('main_admin', 'director', 'manager', 'hr', 'community_manager', 'employee', 'client')),
  can_check_in boolean not null default false,
  can_check_out boolean not null default false,
  can_view_own boolean not null default true,
  can_view_team boolean not null default false,
  can_view_location boolean not null default false,
  can_view_all boolean not null default false,
  can_edit boolean not null default false,
  can_export boolean not null default false,
  can_correct boolean not null default false,
  created_at timestamptz not null default now(),
  unique(role)
);

-- Seed attendance permissions per requirement
insert into public.attendance_permissions (role, can_check_in, can_check_out, can_view_own, can_view_team, can_view_location, can_view_all, can_edit, can_export, can_correct)
values
  ('main_admin', false, false, false, false, false, true, true, true, true),
  ('director', true, true, true, true, true, true, true, true, true),
  ('manager', true, true, true, true, true, true, true, true, true),
  ('hr', true, true, true, true, true, true, true, true, true),
  ('community_manager', true, true, true, false, true, false, false, false, false),
  ('employee', true, true, true, false, false, false, false, false, false),
  ('client', false, false, false, false, false, false, false, false, false)
on conflict (role) do nothing;

-- Attendance reviews
create table if not exists public.attendance_reviews (
  id uuid primary key default gen_random_uuid(),
  attendance_log_id uuid not null references public.attendance_logs(id) on delete cascade,
  reviewer_id uuid not null references public.users(id) on delete restrict,
  action text not null check (action in ('approved', 'rejected', 'corrected')),
  old_status text,
  new_status text,
  reason text,
  created_at timestamptz not null default now()
);

-- Attendance flags
create table if not exists public.attendance_flags (
  id uuid primary key default gen_random_uuid(),
  attendance_log_id uuid not null references public.attendance_logs(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  flag_type text not null check (flag_type in ('late', 'early_leave', 'no_checkout', 'suspicious_location', 'overtime', 'consecutive_absence')),
  severity text not null default 'low' check (severity in ('low', 'medium', 'high', 'critical')),
  description text,
  resolved boolean not null default false,
  resolved_by uuid references public.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_attendance_reviews_log on public.attendance_reviews(attendance_log_id, created_at desc);
create index if not exists idx_attendance_flags_user on public.attendance_flags(user_id, created_at desc);
create index if not exists idx_attendance_flags_unresolved on public.attendance_flags(resolved, created_at desc);

-- ================================
-- 5. APPROVAL WORKFLOW TABLES
-- ================================

create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  workflow_type text not null check (workflow_type in ('payment_verification', 'employee_update', 'attendance_correction', 'leave_approval', 'document_approval', 'task_completion', 'role_change', 'general')),
  entity_type text not null,
  entity_id uuid not null,
  requester_id uuid not null references public.users(id) on delete cascade,
  current_step integer not null default 1,
  total_steps integer not null default 1,
  status text not null default 'pending' check (status in ('pending', 'in_review', 'approved', 'rejected', 'escalated', 'cancelled')),
  title text not null,
  description text,
  metadata jsonb default '{}'::jsonb,
  final_approver_id uuid references public.users(id) on delete set null,
  final_approved_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.approval_steps (
  id uuid primary key default gen_random_uuid(),
  approval_request_id uuid not null references public.approval_requests(id) on delete cascade,
  step_number integer not null,
  approver_role text,
  approver_id uuid references public.users(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'skipped')),
  action_at timestamptz,
  comments text,
  created_at timestamptz not null default now()
);

create table if not exists public.approval_logs (
  id uuid primary key default gen_random_uuid(),
  approval_request_id uuid not null references public.approval_requests(id) on delete cascade,
  step_id uuid references public.approval_steps(id) on delete set null,
  user_id uuid not null references public.users(id) on delete restrict,
  action text not null check (action in ('submitted', 'approved', 'rejected', 'escalated', 'commented', 'cancelled')),
  comments text,
  created_at timestamptz not null default now()
);

create index if not exists idx_approval_requests_requester on public.approval_requests(requester_id, created_at desc);
create index if not exists idx_approval_requests_status on public.approval_requests(status, created_at desc);
create index if not exists idx_approval_requests_type on public.approval_requests(workflow_type, created_at desc);
create index if not exists idx_approval_steps_request on public.approval_steps(approval_request_id, step_number);
create index if not exists idx_approval_logs_request on public.approval_logs(approval_request_id, created_at desc);

-- ================================
-- 6. LEAVE MANAGEMENT TABLES
-- ================================

create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  leave_type text not null check (leave_type in ('casual', 'sick', 'earned', 'unpaid', 'maternity', 'paternity', 'bereavement', 'compensatory', 'other')),
  start_date date not null,
  end_date date not null,
  total_days numeric(4,1) not null,
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'hr_approved', 'manager_approved', 'approved', 'rejected', 'cancelled')),
  hr_reviewed_by uuid references public.users(id) on delete set null,
  hr_reviewed_at timestamptz,
  manager_reviewed_by uuid references public.users(id) on delete set null,
  manager_reviewed_at timestamptz,
  rejection_reason text,
  approval_request_id uuid references public.approval_requests(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leave_requests_user on public.leave_requests(user_id, start_date desc);
create index if not exists idx_leave_requests_status on public.leave_requests(status);

-- ================================
-- 7. HR OPERATIONAL TABLES
-- ================================

create table if not exists public.hr_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete restrict,
  note_type text not null check (note_type in ('general', 'performance', 'conduct', 'appreciation', 'coaching', 'meeting', 'exit')),
  title text not null,
  content text not null,
  is_confidential boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.employee_warnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  issued_by uuid not null references public.users(id) on delete restrict,
  warning_type text not null check (warning_type in ('verbal', 'written', 'final', 'pip')),
  reason text not null,
  description text,
  acknowledgement_required boolean not null default true,
  acknowledged_at timestamptz,
  expires_at date,
  approval_request_id uuid references public.approval_requests(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_hr_notes_user on public.hr_notes(user_id, created_at desc);
create index if not exists idx_employee_warnings_user on public.employee_warnings(user_id, created_at desc);

-- ================================
-- 8. SECURITY + AUDIT TABLES
-- ================================

create table if not exists public.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete set null,
  event_type text not null check (event_type in ('login', 'logout', 'failed_login', 'permission_denied', 'role_changed', 'password_changed', 'account_locked', 'suspicious_activity', 'data_export', 'bulk_operation')),
  severity text not null default 'info' check (severity in ('info', 'low', 'medium', 'high', 'critical')),
  description text,
  ip_address text,
  user_agent text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.role_change_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  changed_by uuid not null references public.users(id) on delete restrict,
  old_role text not null,
  new_role text not null,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_security_events_user on public.security_events(user_id, created_at desc);
create index if not exists idx_security_events_type on public.security_events(event_type, created_at desc);
create index if not exists idx_security_events_severity on public.security_events(severity, created_at desc);
create index if not exists idx_role_change_history_user on public.role_change_history(user_id, created_at desc);

-- ================================
-- 9. ENABLE RLS ON ALL NEW TABLES
-- ================================

alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_permissions enable row level security;
alter table public.module_access_logs enable row level security;
alter table public.client_payments enable row level security;
alter table public.payment_receipts enable row level security;
alter table public.invoices enable row level security;
alter table public.payment_verifications enable row level security;
alter table public.employee_profiles enable row level security;
alter table public.employee_documents enable row level security;
alter table public.departments enable row level security;
alter table public.employee_status_history enable row level security;
alter table public.attendance_permissions enable row level security;
alter table public.attendance_reviews enable row level security;
alter table public.attendance_flags enable row level security;
alter table public.approval_requests enable row level security;
alter table public.approval_steps enable row level security;
alter table public.approval_logs enable row level security;
alter table public.leave_requests enable row level security;
alter table public.hr_notes enable row level security;
alter table public.employee_warnings enable row level security;
alter table public.security_events enable row level security;
alter table public.role_change_history enable row level security;

-- ================================
-- 10. STORAGE BUCKETS
-- ================================

insert into storage.buckets (id, name, public)
values
  ('payment-receipts', 'payment-receipts', false),
  ('employee-documents', 'employee-documents', false),
  ('hr-files', 'hr-files', false)
on conflict (id) do nothing;

-- ================================
-- 11. TRIGGERS
-- ================================

drop trigger if exists trg_client_payments_updated_at on public.client_payments;
create trigger trg_client_payments_updated_at
before update on public.client_payments
for each row execute function public.set_updated_at();

drop trigger if exists trg_invoices_updated_at on public.invoices;
create trigger trg_invoices_updated_at
before update on public.invoices
for each row execute function public.set_updated_at();

drop trigger if exists trg_employee_profiles_updated_at on public.employee_profiles;
create trigger trg_employee_profiles_updated_at
before update on public.employee_profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_employee_documents_updated_at on public.employee_documents;
create trigger trg_employee_documents_updated_at
before update on public.employee_documents
for each row execute function public.set_updated_at();

drop trigger if exists trg_departments_updated_at on public.departments;
create trigger trg_departments_updated_at
before update on public.departments
for each row execute function public.set_updated_at();

drop trigger if exists trg_approval_requests_updated_at on public.approval_requests;
create trigger trg_approval_requests_updated_at
before update on public.approval_requests
for each row execute function public.set_updated_at();

drop trigger if exists trg_leave_requests_updated_at on public.leave_requests;
create trigger trg_leave_requests_updated_at
before update on public.leave_requests
for each row execute function public.set_updated_at();

drop trigger if exists trg_hr_notes_updated_at on public.hr_notes;
create trigger trg_hr_notes_updated_at
before update on public.hr_notes
for each row execute function public.set_updated_at();

drop trigger if exists trg_employee_warnings_updated_at on public.employee_warnings;
create trigger trg_employee_warnings_updated_at
before update on public.employee_warnings
for each row execute function public.set_updated_at();

-- ================================
-- 12. SEED DEFAULT DEPARTMENTS
-- ================================

insert into public.departments (name, description)
values
  ('Operations', 'Facility and day-to-day operations management'),
  ('Community', 'Community management and member engagement'),
  ('Administration', 'Administrative and back-office operations'),
  ('IT', 'Information Technology and technical support'),
  ('Finance', 'Financial planning, accounting, and billing'),
  ('Human Resources', 'HR, recruitment, and people operations'),
  ('Sales', 'Business development and client acquisition'),
  ('Marketing', 'Brand management and marketing campaigns')
on conflict (name) do nothing;
