
-- ==========================================================
-- Migration: Add Manual Attendance Workflow Support
-- ==========================================================

-- 1. Update attendance_logs table
alter table if exists public.attendance_logs
  add column if not exists verified boolean not null default false,
  add column if not exists approval_request_id uuid references public.approval_requests(id) on delete set null;

-- 2. Update approval_requests workflow_type check constraint
do $$
beginw
  -- Drop existing constraint to update it
  alter table public.approval_requests drop constraint if exists approval_requests_workflow_type_check;
  
  -- Re-add with manual_attendance included
  alter table public.approval_requests add constraint approval_requests_workflow_type_check 
    check (workflow_type in (
      'payment_verification', 
      'employee_update', 
      'attendance_correction', 
      'manual_attendance', 
      'leave_approval', 
      'document_approval', 
      'task_completion', 
      'role_change', 
      'general'
    ));
exception
  when others then
    null;
end $$;

-- 3. Update RLS policies to ensure HR can see logs linked to approvals
create policy "attendance_logs_hr_approvals" on public.attendance_logs
  for all using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr', 'manager')
  ));
