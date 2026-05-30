-- Create system_settings table for global feature toggles
CREATE TABLE IF NOT EXISTS system_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID
);

-- Enable RLS
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Only main_admin and director can read/write system settings
CREATE POLICY "Admins can read system settings"
ON system_settings FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.users
        WHERE users.id = auth.uid()
        AND users.role IN ('main_admin', 'director')
    )
);

CREATE POLICY "Admins can update system settings"
ON system_settings FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.users
        WHERE users.id = auth.uid()
        AND users.role IN ('main_admin', 'director')
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.users
        WHERE users.id = auth.uid()
        AND users.role IN ('main_admin', 'director')
    )
);

-- Insert default toggles
INSERT INTO system_settings (key, value, description)
VALUES 
    ('feature_leaves', '{"enabled": true}', 'Global toggle for leave management system'),
    ('feature_payroll', '{"enabled": true}', 'Global toggle for payroll processing'),
    ('maintenance_mode', '{"enabled": false, "message": "System is undergoing maintenance."}', 'Global maintenance mode switch')
ON CONFLICT (key) DO NOTHING;
