-- Add force_password_reset column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS force_password_reset BOOLEAN DEFAULT FALSE;

-- Update existing users to not require reset by default
UPDATE users SET force_password_reset = FALSE WHERE force_password_reset IS NULL;
