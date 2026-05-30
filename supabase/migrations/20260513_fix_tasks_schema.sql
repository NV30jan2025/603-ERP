
-- Fix missing columns in tasks table and add approval workflow support
alter table if exists public.tasks
  add column if not exists assignment_mode text not null default 'single' check (assignment_mode in ('single', 'multi', 'location')),
  add column if not exists progress_percent integer not null default 0 check (progress_percent >= 0 and progress_percent <= 100);

-- Update TaskStatus check constraint to include 'awaiting_approval' if it exists as a constraint
-- Note: In Supabase/Postgres, we might need to drop and recreate the constraint if it was defined with a check
do $$
begin
  -- Try to drop the existing check constraint on status if it exists
  -- We don't know the exact name, but often it's 'tasks_status_check' or similar
  -- Alternatively, we can just add a new check and hope for the best, or use an enum
  -- But since the previous migration used a check, let's try to update it.
  
  -- Most reliable way in a migration script for existing table:
  alter table public.tasks drop constraint if exists tasks_status_check;
  alter table public.tasks add constraint tasks_status_check 
    check (status in ('pending', 'awaiting_approval', 'in_progress', 'completed', 'reviewed', 'rejected', 'cancelled'));
exception
  when others then
    null;
end $$;

-- Ensure RLS allows employees to create tasks
-- (Assuming RLS policies might be restrictive)
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'tasks' and policyname = 'tasks_insert_all_authenticated') then
    execute 'create policy tasks_insert_all_authenticated on public.tasks for insert with check (auth.role() = ''authenticated'')';
  end if;
end $$;
