-- ============================================
-- Ensure Leave Balances Table Exists & Fix RLS
-- ============================================

-- 1. Create Table (if not already applied)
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

-- 2. Enable RLS
alter table public.leave_balances enable row level security;

-- 3. Drop existing policies if any to prevent conflicts
drop policy if exists "leave_balances_select_own" on public.leave_balances;
drop policy if exists "leave_balances_select_admin" on public.leave_balances;
drop policy if exists "leave_balances_manage_admin" on public.leave_balances;

-- 4. Create RLS Policies
create policy "leave_balances_select_own" on public.leave_balances
  for select using (user_id = auth.uid());

create policy "leave_balances_select_admin" on public.leave_balances
  for select using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr', 'manager')
  ));

create policy "leave_balances_manage_admin" on public.leave_balances
  for all using (exists (
    select 1 from public.users where id = auth.uid() and role in ('main_admin', 'director', 'hr')
  ));

-- 5. Trigger for updated_at
drop trigger if exists trg_leave_balances_updated_at on public.leave_balances;
create trigger trg_leave_balances_updated_at
before update on public.leave_balances
for each row execute function public.set_updated_at();
