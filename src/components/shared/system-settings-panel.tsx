"use client";

import * as React from "react";
import { 
  Zap, 
  ShieldAlert, 
  Lock, 
  Settings2, 
  Activity,
  AlertTriangle,
  RefreshCw,
  Power
} from "lucide-react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getSystemSettings, updateSystemSetting } from "@/app/actions/system";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function SystemSettingsPanel() {
  const [settings, setSettings] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [updating, setUpdating] = React.useState<string | null>(null);
  const [isMigrationRequired, setIsMigrationRequired] = React.useState(false);

  const fetchSettings = React.useCallback(async () => {
    setLoading(true);
    try {
      const { data, migrationRequired } = await getSystemSettings();
      setSettings(data);
      setIsMigrationRequired(migrationRequired);
    } catch (error: any) {
      toast.error("Failed to load settings: " + error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleToggle = async (key: string, currentEnabled: boolean) => {
    setUpdating(key);
    try {
      // Find current value object to preserve other fields like "message"
      const currentSetting = settings.find(s => s.key === key);
      const newValue = { 
        ...currentSetting.value, 
        enabled: !currentEnabled 
      };

      await updateSystemSetting(key, newValue);
      
      // Optimistic update
      setSettings(settings.map(s => 
        s.key === key ? { ...s, value: newValue } : s
      ));
      
      toast.success(`${key.replace(/_/g, ' ')} has been ${!currentEnabled ? 'enabled' : 'disabled'}`);
    } catch (error: any) {
      toast.error("Failed to update setting: " + error.message);
    } finally {
      setUpdating(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-muted animate-pulse rounded-2xl" />
        ))}
      </div>
    );
  }

  const featureToggles = settings.filter(s => s.key.startsWith('feature_'));
  const systemToggles = settings.filter(s => !s.key.startsWith('feature_'));

  return (
    <div className="space-y-6">
      {isMigrationRequired && (
        <Card className="border-amber-500/50 bg-amber-500/5 overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-lg shadow-amber-500/20">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-sm font-black uppercase tracking-tight text-amber-700">Database Migration Required</CardTitle>
                <CardDescription className="text-[11px] font-bold text-amber-600/80 uppercase tracking-widest">
                  System settings table is missing in your database
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-xs font-medium text-amber-800 leading-relaxed">
              The control center is currently running in <strong>read-only fallback mode</strong>. To enable saving changes and customize your enterprise modules, please run the migration in your Supabase dashboard.
            </p>
            <div className="bg-black/5 rounded-xl p-4 font-mono text-[10px] text-amber-900 border border-amber-200/50 relative group">
              <pre className="overflow-x-auto whitespace-pre-wrap">
{`DROP TABLE IF EXISTS public.system_settings CASCADE;

CREATE TABLE public.system_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read system settings"
ON public.system_settings FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.users
        WHERE users.id = auth.uid()
        AND users.role IN ('main_admin', 'director')
    )
);

CREATE POLICY "Admins can update system settings"
ON public.system_settings FOR ALL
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

INSERT INTO public.system_settings (key, value, description)
VALUES 
    ('feature_leaves', '{"enabled": true}', 'Global toggle for leave management system'),
    ('feature_payroll', '{"enabled": true}', 'Global toggle for payroll processing'),
    ('maintenance_mode', '{"enabled": false, "message": "System is undergoing maintenance."}', 'Global maintenance mode switch')
ON CONFLICT (key) DO NOTHING;`}
              </pre>
              <Button 
                variant="secondary" 
                size="sm" 
                className="absolute top-2 right-2 h-7 px-3 text-[9px] font-black uppercase tracking-widest bg-amber-100 hover:bg-amber-200 text-amber-700 border-amber-200"
                onClick={() => {
                  navigator.clipboard.writeText(`DROP TABLE IF EXISTS public.system_settings CASCADE;

CREATE TABLE public.system_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read system settings"
ON public.system_settings FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.users
        WHERE users.id = auth.uid()
        AND users.role IN ('main_admin', 'director')
    )
);

CREATE POLICY "Admins can update system settings"
ON public.system_settings FOR ALL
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

INSERT INTO public.system_settings (key, value, description)
VALUES 
    ('feature_leaves', '{"enabled": true}', 'Global toggle for leave management system'),
    ('feature_payroll', '{"enabled": true}', 'Global toggle for payroll processing'),
    ('maintenance_mode', '{"enabled": false, "message": "System is undergoing maintenance."}', 'Global maintenance mode switch')
ON CONFLICT (key) DO NOTHING;`);
                  toast.success("Full SQL copied to clipboard");
                }}
              >
                Copy SQL
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* System Critical Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {systemToggles.map(setting => {
          const isEnabled = setting.value?.enabled;
          const isMaintenance = setting.key === 'maintenance_mode';
          
          return (
            <Card key={setting.key} className={cn(
              "border-border/60 transition-all duration-300 relative overflow-hidden",
              isMaintenance && isEnabled && "ring-2 ring-rose-500/20 border-rose-500/50 bg-rose-500/[0.02]"
            )}>
              <CardHeader className="pb-3 px-6 pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "h-10 w-10 rounded-xl flex items-center justify-center shadow-sm",
                      isMaintenance 
                        ? (isEnabled ? "bg-rose-500 text-white" : "bg-rose-500/10 text-rose-500")
                        : "bg-primary/10 text-primary"
                    )}>
                      {isMaintenance ? <ShieldAlert className="h-5 w-5" /> : <Settings2 className="h-5 w-5" />}
                    </div>
                    <div>
                      <CardTitle className="text-sm font-black uppercase tracking-tight">
                        {setting.key.replace(/_/g, ' ')}
                      </CardTitle>
                      <CardDescription className="text-[11px] font-medium leading-tight mt-1">
                        {setting.description}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {updating === setting.key && <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" />}
                    <Switch 
                      checked={isEnabled} 
                      onCheckedChange={() => handleToggle(setting.key, isEnabled)}
                      disabled={updating === setting.key}
                    />
                  </div>
                </div>
              </CardHeader>
              {isMaintenance && isEnabled && (
                <div className="px-6 pb-6 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex items-start gap-3">
                    <AlertTriangle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
                    <p className="text-[11px] font-bold text-rose-600 leading-normal uppercase tracking-wide">
                      Maintenance Mode is currently ACTIVE. Regular users will be locked out of most operations.
                    </p>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Feature Control Center */}
      <Card className="border-border/60 bg-muted/20">
        <CardHeader className="px-8 pt-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
                <Zap className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-lg font-black uppercase tracking-tighter">Feature Control Board</CardTitle>
                <CardDescription className="text-xs font-bold uppercase tracking-widest text-muted-foreground/70">
                  Dynamic Module Enable/Disable Matrix
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="h-8 px-4 border-primary/20 bg-primary/5 text-primary font-black uppercase tracking-widest text-[10px]">
              {featureToggles.length} Modules Registered
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="px-8 pb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            {featureToggles.map(setting => {
              const isEnabled = setting.value?.enabled;
              return (
                <div 
                  key={setting.key}
                  className={cn(
                    "p-5 rounded-[1.5rem] border transition-all duration-300 flex items-center justify-between",
                    isEnabled 
                      ? "bg-background border-border/60 shadow-sm" 
                      : "bg-muted/50 border-transparent opacity-60 grayscale"
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "h-10 w-10 rounded-2xl flex items-center justify-center",
                      isEnabled ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                    )}>
                      {isEnabled ? <Activity className="h-5 w-5" /> : <Power className="h-5 w-5" />}
                    </div>
                    <div>
                      <p className="text-[13px] font-black uppercase tracking-tight text-foreground">
                        {setting.key.replace('feature_', '').replace(/_/g, ' ')}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest mt-0.5">
                        {isEnabled ? "Active Operational" : "Deactivated"}
                      </p>
                    </div>
                  </div>
                  <Switch 
                    checked={isEnabled} 
                    onCheckedChange={() => handleToggle(setting.key, isEnabled)}
                    disabled={updating === setting.key}
                    className="data-[state=checked]:bg-emerald-500"
                  />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Kill Switch Footer */}
      <div className="flex items-center justify-center py-6">
        <Button 
          variant="ghost" 
          className="text-rose-500 hover:text-rose-600 hover:bg-rose-50/50 rounded-2xl h-12 px-8 font-black uppercase tracking-widest text-[11px] gap-3 border border-transparent hover:border-rose-200 transition-all active:scale-95"
        >
          <Power className="h-4 w-4" />
          Emergency System Shutdown
        </Button>
      </div>
    </div>
  );
}
