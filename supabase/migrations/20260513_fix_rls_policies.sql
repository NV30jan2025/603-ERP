-- ==========================================================
-- Fix: RLS Policies for Phase 4 Tables
-- ==========================================================

-- 1. Permissions and Roles
create policy "permissions_select_all" on public.permissions
  for select using (true);

create policy "role_permissions_select_all" on public.role_permissions
  for select using (true);

create policy "user_permissions_select_own" on public.user_permissions
  for select using (user_id = auth.uid());

create policy "user_permissions_select_all" on public.user_permissions
  for select using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr', 'manager')
  ));

-- 2. Approval Requests
create policy "approvals_select_own" on public.approval_requests
  for select using (requester_id = auth.uid());

create policy "approvals_select_involved" on public.approval_requests
  for select using (exists (
    select 1 from public.approval_steps s 
    where s.approval_request_id = approval_requests.id 
    and (s.approver_id = auth.uid() or exists (
      select 1 from public.users u where u.id = auth.uid() and u.role = s.approver_role
    ))
  ));

create policy "approvals_select_admin" on public.approval_requests
  for select using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr', 'manager')
  ));

create policy "approvals_insert_all" on public.approval_requests
  for insert with check (auth.uid() = requester_id);

create policy "approvals_update_involved" on public.approval_requests
  for update using (
    requester_id = auth.uid() or 
    exists (
      select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr', 'manager')
    )
  );

-- 3. Approval Steps
create policy "approval_steps_select_all" on public.approval_steps
  for select using (exists (
    select 1 from public.approval_requests r where r.id = approval_request_id
  ));

create policy "approval_steps_update_involved" on public.approval_steps
  for update using (
    approver_id = auth.uid() or 
    exists (
      select 1 from public.users where id = auth.uid() and role = approver_role
    ) or
    exists (
      select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director')
    )
  );

-- 4. Leave Requests
create policy "leaves_select_own" on public.leave_requests
  for select using (user_id = auth.uid());

create policy "leaves_select_admin" on public.leave_requests
  for select using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr', 'manager')
  ));

create policy "leaves_insert_own" on public.leave_requests
  for insert with check (user_id = auth.uid());

create policy "leaves_update_admin" on public.leave_requests
  for update using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr', 'manager')
  ));

-- 5. Invoices
create policy "invoices_select_own" on public.invoices
  for select using (user_id = auth.uid());

create policy "invoices_select_admin" on public.invoices
  for select using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'manager')
  ));

create policy "invoices_manage_admin" on public.invoices
  for all using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'manager')
  ));

-- 6. Client Payments
create policy "payments_select_own" on public.client_payments
  for select using (user_id = auth.uid());

create policy "payments_select_admin" on public.client_payments
  for select using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'manager', 'hr')
  ));

create policy "payments_insert_client" on public.client_payments
  for insert with check (user_id = auth.uid());

create policy "payments_manage_admin" on public.client_payments
  for all using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'manager', 'hr')
  ));

-- 7. Employee Profiles
create policy "employee_profiles_select_own" on public.employee_profiles
  for select using (user_id = auth.uid());

create policy "employee_profiles_select_admin" on public.employee_profiles
  for select using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr', 'manager')
  ));

create policy "employee_profiles_manage_hr" on public.employee_profiles
  for all using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr')
  ));

-- 8. Employee Documents
create policy "employee_documents_select_own" on public.employee_documents
  for select using (user_id = auth.uid());

create policy "employee_documents_select_admin" on public.employee_documents
  for select using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr', 'manager')
  ));

create policy "employee_documents_manage_hr" on public.employee_documents
  for all using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr')
  ));
