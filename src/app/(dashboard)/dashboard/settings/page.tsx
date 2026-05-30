"use client";

import { useSession } from "@/components/auth-provider";
import { 
  Settings, 
  User, 
  Bell, 
  Shield, 
  Building2, 
  Lock, 
  Activity, 
  ShieldCheck, 
  Zap,
  Fingerprint,
  Smartphone,
  Key
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { ROLE_LABELS, type UserRole } from "@/types";
import { PermissionMatrix } from "@/components/shared/permission-matrix";
import { SystemSettingsPanel } from "@/components/shared/system-settings-panel";
import { SecurityVault } from "@/components/shared/security-vault";
import { ApiTokenManager } from "@/components/shared/api-token-manager";
import { InstallApp } from "@/components/shared/install-app";

import { useSearchParams } from "react-router-dom";

export default function SettingsPage() {
  const { data: session } = useSession();
  const [searchParams] = useSearchParams();
  const role = (session?.user?.role ?? "employee") as UserRole;
  const isAdmin = ["main_admin", "director"].includes(role);
  
  const defaultTab = searchParams.get("tab") || "profile";

  return (
    <PermissionGate permission="settings:read" fallback={<AccessDenied />}>
      <div className="space-y-8 pb-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <PageHeader
            title="Control Center"
            description="Operational hub for account personalization and global system governance"
          />
          {isAdmin && (
            <div className="flex items-center gap-3 bg-primary/5 border border-primary/20 px-5 py-3 rounded-2xl">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest text-primary/60">Admin Security</span>
                <span className="text-[12px] font-black text-primary">ENHANCED ENFORCEMENT ACTIVE</span>
              </div>
            </div>
          )}
        </div>

        <Tabs defaultValue={defaultTab} className="space-y-8">
          <TabsList className="bg-muted/50 p-1.5 h-14 rounded-2xl gap-2 w-full md:w-auto overflow-x-auto justify-start no-scrollbar">
            <TabsTrigger value="profile" className="cursor-pointer rounded-xl h-11 px-6 data-[state=active]:bg-background data-[state=active]:shadow-lg data-[state=active]:shadow-black/5 gap-2 transition-all group">
              <User className="h-4 w-4 group-data-[state=active]:text-primary transition-colors" />
              <span className="font-bold text-xs uppercase tracking-widest">Personal</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="cursor-pointer rounded-xl h-11 px-6 data-[state=active]:bg-background data-[state=active]:shadow-lg data-[state=active]:shadow-black/5 gap-2 transition-all group">
              <Bell className="h-4 w-4 group-data-[state=active]:text-primary transition-colors" />
              <span className="font-bold text-xs uppercase tracking-widest">Alerts</span>
            </TabsTrigger>
            <TabsTrigger value="app" className="cursor-pointer rounded-xl h-11 px-6 data-[state=active]:bg-background data-[state=active]:shadow-lg data-[state=active]:shadow-black/5 gap-2 transition-all group">
              <Smartphone className="h-4 w-4 group-data-[state=active]:text-primary transition-colors" />
              <span className="font-bold text-xs uppercase tracking-widest">App</span>
            </TabsTrigger>
            <PermissionGate permission="settings:update">
              <TabsTrigger value="system" className="cursor-pointer rounded-xl h-11 px-6 data-[state=active]:bg-background data-[state=active]:shadow-lg data-[state=active]:shadow-black/5 gap-2 transition-all group">
                <Settings className="h-4 w-4 group-data-[state=active]:text-primary transition-colors" />
                <span className="font-bold text-xs uppercase tracking-widest">System</span>
              </TabsTrigger>
            </PermissionGate>
            {role === "main_admin" && (
              <TabsTrigger value="permissions" className="cursor-pointer rounded-xl h-11 px-6 data-[state=active]:bg-background data-[state=active]:shadow-lg data-[state=active]:shadow-black/5 gap-2 transition-all group">
                <Shield className="h-4 w-4 group-data-[state=active]:text-primary transition-colors" />
                <span className="font-bold text-xs uppercase tracking-widest">RBAC Matrix</span>
              </TabsTrigger>
            )}
            <PermissionGate permission="api_keys:read">
              <TabsTrigger value="api" className="cursor-pointer rounded-xl h-11 px-6 data-[state=active]:bg-background data-[state=active]:shadow-lg data-[state=active]:shadow-black/5 gap-2 transition-all group">
                <Key className="h-4 w-4 group-data-[state=active]:text-primary transition-colors" />
                <span className="font-bold text-xs uppercase tracking-widest">API</span>
              </TabsTrigger>
            </PermissionGate>
            <PermissionGate permission="security:read">
              <TabsTrigger value="security" className="cursor-pointer rounded-xl h-11 px-6 data-[state=active]:bg-background data-[state=active]:shadow-lg data-[state=active]:shadow-black/5 gap-2 transition-all group">
                <Fingerprint className="h-4 w-4 group-data-[state=active]:text-primary transition-colors" />
                <span className="font-bold text-xs uppercase tracking-widest">Security</span>
              </TabsTrigger>
            </PermissionGate>
          </TabsList>

          <TabsContent value="profile" className="animate-in fade-in slide-in-from-bottom-2 duration-400">
            <Card className="border-border/60 shadow-xl shadow-black/[0.02] rounded-[2rem] overflow-hidden">
              <CardHeader className="p-8 pb-0">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground shadow-inner">
                    <User className="h-8 w-8" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-black uppercase tracking-tight">Identity Profile</CardTitle>
                    <CardDescription className="text-sm font-medium">
                      Manage your official enterprise credentials
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-8 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Legal Name</Label>
                    <Input
                      defaultValue={session?.user?.name ?? ""}
                      disabled
                      className="h-12 bg-muted/30 border-border/40 rounded-xl px-4 font-bold"
                    />
                  </div>
                  <div className="space-y-3">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Work Email</Label>
                    <Input
                      defaultValue={session?.user?.email ?? ""}
                      disabled
                      className="h-12 bg-muted/30 border-border/40 rounded-xl px-4 font-bold"
                    />
                  </div>
                </div>
                <div className="space-y-3">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Assigned Role</Label>
                  <div>
                    <Badge variant="secondary" className="h-10 px-6 rounded-xl font-black uppercase tracking-widest text-[11px] bg-primary/5 text-primary border-primary/20">
                      {ROLE_LABELS[role]}
                    </Badge>
                  </div>
                </div>
                <Separator className="bg-border/60" />
                <div className="flex justify-end pt-4">
                  <Button disabled variant="secondary" className="rounded-2xl h-12 px-8 font-black uppercase tracking-widest text-[11px] border border-border/40">
                    Update Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="animate-in fade-in slide-in-from-bottom-2 duration-400">
            <Card className="border-border/60 shadow-xl shadow-black/[0.02] rounded-[2rem]">
              <CardHeader className="p-8">
                <CardTitle className="text-xl font-black uppercase tracking-tight">Notification Channels</CardTitle>
                <CardDescription className="text-sm font-medium">
                  Configure real-time notification feeds
                </CardDescription>
              </CardHeader>
              <CardContent className="px-8 pb-8 space-y-1">
                {[
                  { label: "Critical Alerts", desc: "Security breaches and system downtime", icon: Zap },
                  { label: "Task Intelligence", desc: "Assignment updates and deadline warnings", icon: Activity },
                  { label: "Compliance Reports", desc: "Submission reminders and audit results", icon: ShieldCheck },
                  { label: "Broadcasts", desc: "Global administrative announcements", icon: Bell },
                ].map((item, i) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between p-6 rounded-2xl hover:bg-muted/30 transition-colors border-b last:border-0 border-border/40"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-xl bg-background border border-border/60 flex items-center justify-center text-muted-foreground">
                        <item.icon className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-black uppercase tracking-tight">{item.label}</p>
                        <p className="text-[11px] font-medium text-muted-foreground">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <Switch defaultChecked className="data-[state=checked]:bg-primary" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="app" className="animate-in fade-in slide-in-from-bottom-2 duration-400">
            <div className="max-w-2xl mx-auto">
              <InstallApp />
            </div>
          </TabsContent>

          <TabsContent value="system" className="animate-in fade-in slide-in-from-bottom-2 duration-400">
            <SystemSettingsPanel />
          </TabsContent>

          {role === "main_admin" && (
            <TabsContent value="permissions" className="animate-in fade-in slide-in-from-bottom-2 duration-400">
              <PermissionMatrix />
            </TabsContent>
          )}

          <PermissionGate permission="security:read">
            <TabsContent value="security" className="animate-in fade-in slide-in-from-bottom-2 duration-400">
              <SecurityVault />
            </TabsContent>
          </PermissionGate>

          <PermissionGate permission="api_keys:read">
            <TabsContent value="api" className="animate-in fade-in slide-in-from-bottom-2 duration-400">
              <ApiTokenManager />
            </TabsContent>
          </PermissionGate>
        </Tabs>
      </div>
    </PermissionGate>
  );
}

