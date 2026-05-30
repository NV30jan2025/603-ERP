-- ============================================
-- Migration: 20260519_fix_reports_type_constraint
-- Updates public.reports check constraint to match TypeScript ReportType
-- ============================================

ALTER TABLE public.reports DROP CONSTRAINT IF EXISTS reports_report_type_check;

ALTER TABLE public.reports ADD CONSTRAINT reports_report_type_check CHECK (
  report_type IN (
    'work_report',
    'morning',
    'midday',
    'end_of_day',
    'facility_audit',
    'inventory_check',
    'community_incident',
    'compliance_report'
  )
);
