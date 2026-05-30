
-- Migration: Ensure email uniqueness in public.users
-- Created at: 2026-05-14
-- This migration ensures that the email column in the users table has a unique constraint.

DO $$
BEGIN
    -- 1. Check if the constraint already exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'users_email_key' 
        AND table_name = 'users'
    ) THEN
        -- 2. Add the unique constraint
        -- Note: This will fail if there are already duplicate emails in the table.
        -- If duplicates exist, the admin must resolve them before this migration can succeed.
        ALTER TABLE public.users ADD CONSTRAINT users_email_key UNIQUE (email);
    END IF;
END $$;
