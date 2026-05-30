-- ==========================================================
-- Phase 5: Enterprise Operations, Communications, Analytics
-- ==========================================================

-- ================================
-- 1. INTERNAL COMMUNICATIONS
-- ================================

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  category text not null default 'general' check (category in ('general', 'policy', 'event', 'maintenance', 'urgent', 'celebration')),
  target_roles text[] default '{}',
  target_locations uuid[] default '{}',
  author_id uuid not null references public.users(id) on delete cascade,
  is_pinned boolean not null default false,
  is_active boolean not null default true,
  published_at timestamptz,
  expires_at timestamptz,
  read_by uuid[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_announcements_active on public.announcements(is_active, published_at desc);
create index if not exists idx_announcements_author on public.announcements(author_id, created_at desc);
create index if not exists idx_announcements_priority on public.announcements(priority, created_at desc);

create table if not exists public.discussion_threads (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  category text not null default 'general' check (category in ('general', 'operations', 'hr', 'technical', 'feedback', 'ideas')),
  author_id uuid not null references public.users(id) on delete cascade,
  location_id uuid references public.locations(id) on delete set null,
  is_pinned boolean not null default false,
  is_locked boolean not null default false,
  is_resolved boolean not null default false,
  reply_count integer not null default 0,
  last_reply_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.discussion_replies (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.discussion_threads(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  parent_reply_id uuid references public.discussion_replies(id) on delete set null,
  is_solution boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_discussion_threads_author on public.discussion_threads(author_id, created_at desc);
create index if not exists idx_discussion_threads_category on public.discussion_threads(category, created_at desc);
create index if not exists idx_discussion_replies_thread on public.discussion_replies(thread_id, created_at asc);

-- ================================
-- 2. LEAVE BALANCE MANAGEMENT
-- ================================

create table if not exists public.leave_balances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  leave_type text not null check (leave_type in ('casual', 'sick', 'earned', 'unpaid', 'maternity', 'paternity', 'bereavement', 'compensatory', 'other')),
  fiscal_year text not null default extract(year from current_date)::text,
  total_allocated numeric(5,1) not null default 0,
  used numeric(5,1) not null default 0,
  pending numeric(5,1) not null default 0,
  carried_forward numeric(5,1) not null default 0,
  expires_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, leave_type, fiscal_year)
);

create index if not exists idx_leave_balances_user on public.leave_balances(user_id, fiscal_year);

-- ================================
-- 3. ESCALATION ENGINE
-- ================================

create table if not exists public.escalation_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  trigger_type text not null check (trigger_type in ('overdue_task', 'unresolved_flag', 'pending_approval', 'absent_streak', 'late_streak', 'pending_report', 'custom')),
  threshold_value integer not null default 1,
  threshold_unit text not null default 'count' check (threshold_unit in ('count', 'hours', 'days')),
  escalate_to_role text not null check (escalate_to_role in ('main_admin', 'director', 'manager', 'hr')),
  notify_roles text[] default '{}',
  auto_escalate boolean not null default true,
  is_active boolean not null default true,
  created_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.escalation_incidents (
  id uuid primary key default gen_random_uuid(),
  rule_id uuid not null references public.escalation_rules(id) on delete cascade,
  trigger_type text not null,
  entity_type text not null,
  entity_id uuid not null,
  affected_user_id uuid references public.users(id) on delete set null,
  escalated_to_user_id uuid references public.users(id) on delete set null,
  escalated_to_role text not null,
  severity text not null default 'medium' check (severity in ('low', 'medium', 'high', 'critical')),
  status text not null default 'open' check (status in ('open', 'acknowledged', 'in_progress', 'resolved', 'dismissed')),
  title text not null,
  description text,
  resolution_notes text,
  resolved_by uuid references public.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_escalation_rules_active on public.escalation_rules(is_active, trigger_type);
create index if not exists idx_escalation_incidents_status on public.escalation_incidents(status, created_at desc);
create index if not exists idx_escalation_incidents_user on public.escalation_incidents(affected_user_id, created_at desc);

-- ================================
-- 4. PAYROLL-READY ARCHITECTURE
-- ================================

create table if not exists public.payroll_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  base_salary numeric(12,2) not null default 0,
  total_deductions numeric(12,2) not null default 0,
  total_additions numeric(12,2) not null default 0,
  net_pay numeric(12,2) not null default 0,
  working_days integer not null default 0,
  present_days integer not null default 0,
  leave_days numeric(4,1) not null default 0,
  absent_days numeric(4,1) not null default 0,
  late_days integer not null default 0,
  overtime_hours numeric(6,2) not null default 0,
  status text not null default 'draft' check (status in ('draft', 'calculated', 'reviewed', 'approved', 'paid', 'cancelled')),
  approved_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  notes text,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payroll_adjustments (
  id uuid primary key default gen_random_uuid(),
  payroll_id uuid not null references public.payroll_records(id) on delete cascade,
  type text not null check (type in ('bonus', 'deduction', 'reimbursement', 'advance', 'tax', 'insurance', 'provident_fund', 'other')),
  category text not null default 'other',
  amount numeric(12,2) not null,
  description text not null,
  created_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index if not exists idx_payroll_records_user on public.payroll_records(user_id, period_start desc);
create index if not exists idx_payroll_records_status on public.payroll_records(status, period_start desc);
create index if not exists idx_payroll_adjustments_payroll on public.payroll_adjustments(payroll_id);

-- ================================
-- 5. PERFORMANCE MANAGEMENT
-- ================================

create table if not exists public.performance_reviews (
  id uuid primary key default gen_random_uuid(),
  employee_user_id uuid not null references public.users(id) on delete cascade,
  reviewer_user_id uuid not null references public.users(id) on delete restrict,
  review_period text not null,
  review_type text not null default 'quarterly' check (review_type in ('monthly', 'quarterly', 'semi_annual', 'annual', 'probation', 'pip')),
  overall_rating numeric(3,1) check (overall_rating >= 1 and overall_rating <= 5),
  strengths text,
  improvements text,
  goals_met text,
  goals_missed text,
  reviewer_comments text,
  employee_comments text,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'acknowledged', 'disputed', 'finalized')),
  acknowledged_at timestamptz,
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.performance_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  review_id uuid references public.performance_reviews(id) on delete set null,
  title text not null,
  description text,
  target_date date,
  progress integer not null default 0 check (progress >= 0 and progress <= 100),
  status text not null default 'active' check (status in ('active', 'completed', 'missed', 'deferred', 'cancelled')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  created_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_performance_reviews_employee on public.performance_reviews(employee_user_id, created_at desc);
create index if not exists idx_performance_reviews_reviewer on public.performance_reviews(reviewer_user_id, created_at desc);
create index if not exists idx_performance_goals_user on public.performance_goals(user_id, target_date);

-- ================================
-- 6. KPI & ANALYTICS METRICS
-- ================================

create table if not exists public.kpi_metrics (
  id uuid primary key default gen_random_uuid(),
  metric_name text not null,
  metric_category text not null check (metric_category in ('hr', 'operations', 'finance', 'attendance', 'performance', 'engagement')),
  value numeric(14,4) not null,
  previous_value numeric(14,4),
  unit text not null default 'count' check (unit in ('count', 'percentage', 'currency', 'days', 'hours', 'rating')),
  period_start date not null,
  period_end date not null,
  location_id uuid references public.locations(id) on delete set null,
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_kpi_metrics_category on public.kpi_metrics(metric_category, period_start desc);
create index if not exists idx_kpi_metrics_name on public.kpi_metrics(metric_name, period_start desc);

-- ================================
-- 7. ENABLE RLS ON ALL NEW TABLES
-- ================================

alter table public.announcements enable row level security;
alter table public.discussion_threads enable row level security;
alter table public.discussion_replies enable row level security;
alter table public.leave_balances enable row level security;
alter table public.escalation_rules enable row level security;
alter table public.escalation_incidents enable row level security;
alter table public.payroll_records enable row level security;
alter table public.payroll_adjustments enable row level security;
alter table public.performance_reviews enable row level security;
alter table public.performance_goals enable row level security;
alter table public.kpi_metrics enable row level security;

-- ================================
-- 8. TRIGGERS
-- ================================

drop trigger if exists trg_announcements_updated_at on public.announcements;
create trigger trg_announcements_updated_at
before update on public.announcements
for each row execute function public.set_updated_at();

drop trigger if exists trg_discussion_threads_updated_at on public.discussion_threads;
create trigger trg_discussion_threads_updated_at
before update on public.discussion_threads
for each row execute function public.set_updated_at();

drop trigger if exists trg_discussion_replies_updated_at on public.discussion_replies;
create trigger trg_discussion_replies_updated_at
before update on public.discussion_replies
for each row execute function public.set_updated_at();

drop trigger if exists trg_leave_balances_updated_at on public.leave_balances;
create trigger trg_leave_balances_updated_at
before update on public.leave_balances
for each row execute function public.set_updated_at();

drop trigger if exists trg_escalation_rules_updated_at on public.escalation_rules;
create trigger trg_escalation_rules_updated_at
before update on public.escalation_rules
for each row execute function public.set_updated_at();

drop trigger if exists trg_escalation_incidents_updated_at on public.escalation_incidents;
create trigger trg_escalation_incidents_updated_at
before update on public.escalation_incidents
for each row execute function public.set_updated_at();

drop trigger if exists trg_payroll_records_updated_at on public.payroll_records;
create trigger trg_payroll_records_updated_at
before update on public.payroll_records
for each row execute function public.set_updated_at();

drop trigger if exists trg_performance_reviews_updated_at on public.performance_reviews;
create trigger trg_performance_reviews_updated_at
before update on public.performance_reviews
for each row execute function public.set_updated_at();

drop trigger if exists trg_performance_goals_updated_at on public.performance_goals;
create trigger trg_performance_goals_updated_at
before update on public.performance_goals
for each row execute function public.set_updated_at();

-- ================================
-- 9. AUTO-INCREMENT REPLY COUNT FUNCTION
-- ================================

create or replace function public.update_thread_reply_count()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    update public.discussion_threads 
    set reply_count = reply_count + 1, 
        last_reply_at = now()
    where id = NEW.thread_id;
  elsif TG_OP = 'DELETE' then
    update public.discussion_threads 
    set reply_count = greatest(0, reply_count - 1)
    where id = OLD.thread_id;
  end if;
  return coalesce(NEW, OLD);
end;
$$ language plpgsql;

drop trigger if exists trg_discussion_reply_count on public.discussion_replies;
create trigger trg_discussion_reply_count
after insert or delete on public.discussion_replies
for each row execute function public.update_thread_reply_count();

-- ================================
-- 10. SEED DEFAULT LEAVE POLICIES
-- ================================

-- Default escalation rules
insert into public.escalation_rules (name, description, trigger_type, threshold_value, threshold_unit, escalate_to_role, notify_roles, created_by)
select 
  'Overdue Task (3 days)', 
  'Escalate when a task remains overdue for more than 3 days', 
  'overdue_task', 3, 'days', 'manager', 
  array['manager', 'hr'],
  id
from public.users where role = 'main_admin' limit 1
on conflict do nothing;

insert into public.escalation_rules (name, description, trigger_type, threshold_value, threshold_unit, escalate_to_role, notify_roles, created_by)
select 
  'Unresolved Attendance Flag (2 days)', 
  'Escalate unresolved attendance flags after 2 days', 
  'unresolved_flag', 2, 'days', 'hr', 
  array['hr', 'manager'],
  id
from public.users where role = 'main_admin' limit 1
on conflict do nothing;

insert into public.escalation_rules (name, description, trigger_type, threshold_value, threshold_unit, escalate_to_role, notify_roles, created_by)
select 
  'Pending Approval (48 hours)', 
  'Escalate approvals pending for more than 48 hours', 
  'pending_approval', 48, 'hours', 'director', 
  array['director', 'manager'],
  id
from public.users where role = 'main_admin' limit 1
on conflict do nothing;

insert into public.escalation_rules (name, description, trigger_type, threshold_value, threshold_unit, escalate_to_role, notify_roles, created_by)
select 
  'Consecutive Absence (3 days)', 
  'Escalate when an employee is absent for 3 consecutive days', 
  'absent_streak', 3, 'days', 'hr', 
  array['hr', 'manager'],
  id
from public.users where role = 'main_admin' limit 1
on conflict do nothing;
