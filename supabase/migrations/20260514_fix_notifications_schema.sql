-- ==========================================================
-- Fix: Add missing columns to notifications table
-- ==========================================================

alter table if exists public.notifications
  add column if not exists read_at timestamptz,
  add column if not exists entity_type text,
  add column if not exists entity_id uuid;
