-- Add RLS policies for departments

-- Drop existing if any
drop policy if exists "allow_read_all_departments" on public.departments;
drop policy if exists "allow_manage_departments" on public.departments;

-- Allow all authenticated users to read departments
create policy "allow_read_all_departments"
    on public.departments for select
    to authenticated
    using (true);

-- Allow admins and HR to manage departments
create policy "allow_manage_departments"
    on public.departments for all
    to authenticated
    using (
        exists (
            select 1 from public.users u
            where u.id = auth.uid()
            and u.role in ('main_admin', 'director', 'manager', 'hr')
        )
    );
