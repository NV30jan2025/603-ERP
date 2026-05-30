-- ==========================================================
-- Phase 2: Operational workflows (attendance/tasks/reports)
-- ==========================================================

-- -------------------------------
-- shared helper
-- -------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -------------------------------
-- attendance upgrades
-- -------------------------------
alter table if exists public.attendance_logs
  add column if not exists check_in_latitude double precision,
  add column if not exists check_in_longitude double precision,
  add column if not exists check_out_latitude double precision,
  add column if not exists check_out_longitude double precision;

create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  attendance_log_id uuid references public.attendance_logs(id) on delete set null,
  user_id uuid not null references public.users(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete restrict,
  check_in_time timestamptz not null default now(),
  check_out_time timestamptz,
  check_in_latitude double precision,
  check_in_longitude double precision,
  check_out_latitude double precision,
  check_out_longitude double precision,
  notes text,
  status text not null default 'checked_in' check (status in ('checked_in', 'checked_out', 'no_show')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attendance_status_logs (
  id uuid primary key default gen_random_uuid(),
  attendance_log_id uuid not null references public.attendance_logs(id) on delete cascade,
  old_status text,
  new_status text not null check (new_status in ('present', 'late', 'half_day', 'absent', 'leave')),
  changed_by uuid not null references public.users(id) on delete restrict,
  change_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_attendance_sessions_user_date
  on public.attendance_sessions(user_id, check_in_time desc);
create index if not exists idx_attendance_sessions_location_date
  on public.attendance_sessions(location_id, check_in_time desc);
create index if not exists idx_attendance_status_logs_log
  on public.attendance_status_logs(attendance_log_id, created_at desc);

drop trigger if exists trg_attendance_sessions_updated_at on public.attendance_sessions;
create trigger trg_attendance_sessions_updated_at
before update on public.attendance_sessions
for each row execute function public.set_updated_at();

-- -------------------------------
-- task workflow upgrades
-- -------------------------------
alter table if exists public.tasks
  add column if not exists assignment_mode text not null default 'single' check (assignment_mode in ('single', 'multi', 'location')),
  add column if not exists progress_percent integer not null default 0 check (progress_percent >= 0 and progress_percent <= 100),
  add column if not exists reviewed_at timestamptz,
  add column if not exists reviewed_by uuid references public.users(id) on delete set null,
  add column if not exists rejected_reason text;

create table if not exists public.task_assignments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid references public.users(id) on delete cascade,
  role text,
  location_id uuid references public.locations(id) on delete set null,
  assigned_by uuid not null references public.users(id) on delete restrict,
  assignment_type text not null check (assignment_type in ('user', 'role', 'location')),
  created_at timestamptz not null default now()
);

create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  comment text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.task_attachments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  file_path text not null,
  file_url text not null,
  file_name text not null,
  mime_type text,
  file_size bigint,
  uploaded_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.task_activity_logs (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete restrict,
  action text not null,
  details jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_task_assignments_task on public.task_assignments(task_id);
create index if not exists idx_task_assignments_user on public.task_assignments(user_id);
create index if not exists idx_task_comments_task on public.task_comments(task_id, created_at desc);
create index if not exists idx_task_attachments_task on public.task_attachments(task_id, created_at desc);
create index if not exists idx_task_activity_logs_task on public.task_activity_logs(task_id, created_at desc);

-- -------------------------------
-- report workflow upgrades
-- -------------------------------
alter table if exists public.reports
  add column if not exists approved_by uuid references public.users(id) on delete set null,
  add column if not exists approved_at timestamptz,
  add column if not exists rejected_by uuid references public.users(id) on delete set null,
  add column if not exists rejected_at timestamptz,
  add column if not exists rejection_reason text;

create table if not exists public.report_entries (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  completed_work text,
  pending_work text,
  blockers text,
  employee_updates text,
  location_updates text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.report_attachments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  file_path text not null,
  file_url text not null,
  file_name text not null,
  mime_type text,
  file_size bigint,
  uploaded_by uuid not null references public.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.report_reviews (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  reviewer_id uuid not null references public.users(id) on delete restrict,
  action text not null check (action in ('approved', 'rejected', 'reviewed')),
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_report_entries_report on public.report_entries(report_id);
create index if not exists idx_report_attachments_report on public.report_attachments(report_id, created_at desc);
create index if not exists idx_report_reviews_report on public.report_reviews(report_id, created_at desc);

drop trigger if exists trg_report_entries_updated_at on public.report_entries;
create trigger trg_report_entries_updated_at
before update on public.report_entries
for each row execute function public.set_updated_at();

-- -------------------------------
-- notifications
-- -------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info' check (
    type in (
      'task_assigned',
      'report_reminder',
      'attendance_reminder',
      'overdue_task_alert',
      'approval_notice',
      'rejection_notice',
      'info'
    )
  ),
  action_url text,
  entity_type text,
  entity_id uuid,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_created
  on public.notifications(user_id, created_at desc);
create index if not exists idx_notifications_user_unread
  on public.notifications(user_id, is_read);

-- -------------------------------
-- generic file uploads table
-- -------------------------------
create table if not exists public.file_uploads (
  id uuid primary key default gen_random_uuid(),
  bucket text not null,
  path text not null unique,
  file_name text not null,
  file_size bigint,
  mime_type text,
  uploaded_by uuid references public.users(id) on delete set null,
  entity_type text,
  entity_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists idx_file_uploads_entity
  on public.file_uploads(entity_type, entity_id, created_at desc);

-- -------------------------------
-- location user assignment map
-- -------------------------------
create table if not exists public.location_user_assignments (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  assigned_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(location_id, user_id)
);

create index if not exists idx_location_user_assignments_user
  on public.location_user_assignments(user_id);

-- -------------------------------
-- RLS
-- -------------------------------
alter table public.attendance_sessions enable row level security;
alter table public.attendance_status_logs enable row level security;
alter table public.task_assignments enable row level security;
alter table public.task_comments enable row level security;
alter table public.task_attachments enable row level security;
alter table public.task_activity_logs enable row level security;
alter table public.report_entries enable row level security;
alter table public.report_attachments enable row level security;
alter table public.report_reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.file_uploads enable row level security;
alter table public.location_user_assignments enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'notifications' and policyname = 'notifications_select_own') then
    execute 'create policy notifications_select_own on public.notifications for select using (user_id = auth.uid())';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'notifications' and policyname = 'notifications_update_own') then
    execute 'create policy notifications_update_own on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid())';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'task_comments' and policyname = 'task_comments_select_by_visibility') then
    execute 'create policy task_comments_select_by_visibility on public.task_comments for select using (exists (select 1 from public.tasks t where t.id = task_comments.task_id and (t.assigned_by = auth.uid() or t.assigned_to = auth.uid() or exists (select 1 from public.task_assignments ta where ta.task_id = t.id and ta.user_id = auth.uid()))))';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'task_comments' and policyname = 'task_comments_insert_self') then
    execute 'create policy task_comments_insert_self on public.task_comments for insert with check (user_id = auth.uid())';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'report_entries' and policyname = 'report_entries_select_by_owner_or_reviewer') then
    execute 'create policy report_entries_select_by_owner_or_reviewer on public.report_entries for select using (exists (select 1 from public.reports r where r.id = report_entries.report_id and (r.user_id = auth.uid() or r.reviewed_by = auth.uid() or r.approved_by = auth.uid() or r.rejected_by = auth.uid())))';
  end if;
end
$$;

-- -------------------------------
-- storage buckets and policies
-- -------------------------------
insert into storage.buckets (id, name, public)
values
  ('report-attachments', 'report-attachments', false),
  ('task-attachments', 'task-attachments', false),
  ('profile-images', 'profile-images', false),
  ('proof-documents', 'proof-documents', false)
on conflict (id) do nothing;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'storage_select_own_ops_files') then
    execute 'create policy storage_select_own_ops_files on storage.objects for select using (bucket_id in (''report-attachments'', ''task-attachments'', ''profile-images'', ''proof-documents'') and owner = auth.uid())';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'storage_insert_own_ops_files') then
    execute 'create policy storage_insert_own_ops_files on storage.objects for insert with check (bucket_id in (''report-attachments'', ''task-attachments'', ''profile-images'', ''proof-documents'') and owner = auth.uid())';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'storage_update_own_ops_files') then
    execute 'create policy storage_update_own_ops_files on storage.objects for update using (bucket_id in (''report-attachments'', ''task-attachments'', ''profile-images'', ''proof-documents'') and owner = auth.uid()) with check (bucket_id in (''report-attachments'', ''task-attachments'', ''profile-images'', ''proof-documents'') and owner = auth.uid())';
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'storage_delete_own_ops_files') then
    execute 'create policy storage_delete_own_ops_files on storage.objects for delete using (bucket_id in (''report-attachments'', ''task-attachments'', ''profile-images'', ''proof-documents'') and owner = auth.uid())';
  end if;
end
$$;
