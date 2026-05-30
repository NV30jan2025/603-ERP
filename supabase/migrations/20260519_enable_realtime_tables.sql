-- ============================================
-- Migration: 20260519_enable_realtime_tables
-- Enables Supabase Realtime (postgres_changes)
-- on core operational tables so the dashboard,
-- tasks, escalations, and approvals pages
-- receive live WAL-based updates.
-- ============================================

-- Supabase Realtime works via logical replication.
-- Tables must be added to the supabase_realtime publication.
-- We check for table existence before adding to ensure safety.

DO $$
BEGIN
  -- Tasks
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tasks') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'tasks'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
      RAISE NOTICE 'Added tasks to supabase_realtime';
    END IF;
  END IF;

  -- Task Assignments
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'task_assignments') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'task_assignments'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.task_assignments;
      RAISE NOTICE 'Added task_assignments to supabase_realtime';
    END IF;
  END IF;

  -- Task Comments
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'task_comments') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'task_comments'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.task_comments;
      RAISE NOTICE 'Added task_comments to supabase_realtime';
    END IF;
  END IF;

  -- Escalation Incidents
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'escalation_incidents') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'escalation_incidents'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.escalation_incidents;
      RAISE NOTICE 'Added escalation_incidents to supabase_realtime';
    END IF;
  END IF;

  -- Escalation Rules
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'escalation_rules') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'escalation_rules'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.escalation_rules;
      RAISE NOTICE 'Added escalation_rules to supabase_realtime';
    END IF;
  END IF;

  -- Workflow Requests (Approvals)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'workflow_requests') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'workflow_requests'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.workflow_requests;
      RAISE NOTICE 'Added workflow_requests to supabase_realtime';
    END IF;
  END IF;

  -- Reports
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'reports') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'reports'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.reports;
      RAISE NOTICE 'Added reports to supabase_realtime';
    END IF;
  END IF;

  -- Attendance Logs
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'attendance_logs') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'attendance_logs'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_logs;
      RAISE NOTICE 'Added attendance_logs to supabase_realtime';
    END IF;
  END IF;

  -- Notifications
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'notifications') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
      RAISE NOTICE 'Added notifications to supabase_realtime';
    END IF;
  END IF;

  -- Leave Requests
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'leave_requests') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND tablename = 'leave_requests'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.leave_requests;
      RAISE NOTICE 'Added leave_requests to supabase_realtime';
    END IF;
  END IF;

END $$;
