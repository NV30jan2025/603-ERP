-- ============================================
-- Migration: Add 'paid' leave type
-- ============================================
-- Drops existing check constraints on leave_balances and leave_requests
-- and adds updated constraints containing 'paid'.
-- ============================================

-- 1. Update leave_balances constraint
ALTER TABLE public.leave_balances DROP CONSTRAINT IF EXISTS leave_balances_leave_type_check;
ALTER TABLE public.leave_balances ADD CONSTRAINT leave_balances_leave_type_check CHECK (
  leave_type IN ('casual', 'sick', 'earned', 'unpaid', 'maternity', 'paternity', 'bereavement', 'compensatory', 'other', 'paid')
);

-- 2. Update leave_requests constraint
ALTER TABLE public.leave_requests DROP CONSTRAINT IF EXISTS leave_requests_leave_type_check;
ALTER TABLE public.leave_requests ADD CONSTRAINT leave_requests_leave_type_check CHECK (
  leave_type IN ('casual', 'sick', 'earned', 'unpaid', 'maternity', 'paternity', 'bereavement', 'compensatory', 'other', 'paid')
);
