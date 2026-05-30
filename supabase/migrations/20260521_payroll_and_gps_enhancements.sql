-- Migration: Add payroll parameters to employee profiles and google maps link to locations
-- Created at: 2026-05-21

-- Alter public.employee_profiles table
ALTER TABLE public.employee_profiles 
  ADD COLUMN IF NOT EXISTS bonus_structure TEXT,
  ADD COLUMN IF NOT EXISTS pf_number TEXT,
  ADD COLUMN IF NOT EXISTS incentive_eligibility BOOLEAN DEFAULT FALSE;

-- Alter public.locations table
ALTER TABLE public.locations
  ADD COLUMN IF NOT EXISTS gmaps_url TEXT;
