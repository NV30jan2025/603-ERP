"use client";

import { Fragment, useEffect, useState, useMemo } from "react";
import { ROLE_LABELS, type UserRole } from "@/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Shield, ShieldCheck, ShieldAlert, Search, Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { getPermissionsCatalog, getRolePermissions, toggleRolePermission } from "@/app/actions/system";
import { toast } from "sonner";

export default function PermissionsPage() {
  const [search, setSearch] = useState("");
  const [catalog, setCatalog] = useState<{ module: string; action: string }[]>([]);
  const [dbPermissions, setDbPermissions] = useState<Array<{
    role: string;
    permission: {
      module: string;
      action: string;
    };
  }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  const roles = Object.keys(ROLE_LABELS) as UserRole[];

  useEffect(() => {
    async function loadData() {
      try {
        const [catData, data] = await Promise.all([
          getPermissionsCatalog(),
          getRolePermissions(),
        ]);

        setCatalog(catData || []);

        const normalizedPermissions = (data ?? []).flatMap((entry: any) => {
          const permissions: Array<{ module?: string; action?: string } | null | undefined> = Array.isArray(entry.permission)
            ? entry.permission
            : [entry.permission];

          return permissions
            .filter(
              (permission): permission is { module: string; action: string } =>
                Boolean(permission?.module && permission?.action)
            )
            .map((permission) => ({
              role: entry.role,
              permission: {
                module: permission.module,
                action: permission.action,
              },
            }));
        });

        setDbPermissions(normalizedPermissions);
      } catch (error) {
        console.error("Error loading permissions:", error);
        toast.error("Failed to load permissions from database");
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  const hasAccess = (role: string, module: string, action: string) => {
    return dbPermissions.some(
      (p) =>
        p.role === role &&
        p.permission.module === module &&
        p.permission.action === action
    );
  };

  const handleToggle = async (role: string, module: string, action: string) => {
    const currentState = hasAccess(role, module, action);
    
    // Optimistic UI update
    const prevPermissions = [...dbPermissions];
    if (currentState) {
      setDbPermissions(dbPermissions.filter(
        (p) => !(p.role === role && p.permission.module === module && p.permission.action === action)
      ));
    } else {
      setDbPermissions([...dbPermissions, {
        role,
        permission: { module, action }
      }]);
    }

    try {
      await toggleRolePermission(role, module, action, !currentState);
      toast.success(`Permission ${!currentState ? "granted" : "revoked"} for ${ROLE_LABELS[role as UserRole]}`);
    } catch (error) {
      console.error("Error toggling permission:", error);
      toast.error("Failed to update permission");
      setDbPermissions(prevPermissions); // Rollback
    }
  };

  // Group catalog by module and filter by search (module or action)
  const groupedCatalog = useMemo(() => {
    const searchLower = (search || "").toLowerCase();
    const filtered = catalog.filter(p => {
      const mod = (p?.module || "").toLowerCase();
      const act = (p?.action || "").toLowerCase();
      return mod.includes(searchLower) || act.includes(searchLower);
    });
    const grouped: Record<string, { module: string; action: string }[]> = {};
    for (const p of filtered) {
      if (p && p.module) {
        if (!grouped[p.module]) grouped[p.module] = [];
        grouped[p.module].push(p);
      }
    }
    return grouped;
  }, [catalog, search]);
 
  return (
    <div className="p-8 space-y-8 max-w-[1600px] mx-auto pb-20">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 shadow-xl shadow-primary/10">
            <Shield className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-[1000] tracking-tight text-gradient leading-tight">Visual Permission Matrix</h1>
            <p className="text-muted-foreground font-medium text-sm">Fine-grained access control management for all system roles</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
            <Input
              placeholder="Filter modules..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white/5 border-white/10 rounded-xl h-11 text-sm focus:ring-primary/20 glass"
            />
          </div>
        </div>
      </div>

      <Card className="glass-card premium-border overflow-hidden rounded-[2rem] shadow-2xl">
        <CardHeader className="border-b border-white/5 bg-white/5 p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <CardTitle className="text-xl font-black tracking-tight uppercase tracking-widest text-primary/80">Access Control Grid</CardTitle>
              <CardDescription className="text-sm font-medium">Toggle permissions across modules and roles in real-time</CardDescription>
            </div>
            <Badge variant="outline" className="w-fit bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
              Live Database Mapping
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-white/[0.02]">
                <TableRow className="border-white/5 hover:bg-transparent">
                  <TableHead className="w-[280px] font-black uppercase tracking-widest text-[10px] py-6 px-8 sticky left-0 bg-background z-20">Module & Action</TableHead>
                  {roles.map((role) => (
                    <TableHead key={role} className="text-center font-black uppercase tracking-widest text-[10px] py-6 px-4 min-w-[120px]">
                      {ROLE_LABELS[role]}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i} className="animate-pulse">
                      <TableCell colSpan={roles.length + 1} className="p-8">
                        <div className="h-4 bg-white/5 rounded-full w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : Object.entries(groupedCatalog).map(([module, perms]) => (
                  <Fragment key={module}>
                    <TableRow className="bg-white/5 border-white/5">
                      <TableCell colSpan={roles.length + 1} className="py-2 px-8">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary/60">{module}</span>
                          <Badge variant="outline" className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest border-white/10 bg-white/5">
                            {perms.length} Actions
                          </Badge>
                        </div>
                      </TableCell>
                    </TableRow>
                    {perms.map((p) => (
                      <TableRow key={`${p.module}-${p.action}`} className="border-white/5 hover:bg-white/5 transition-all duration-300 group">
                        <TableCell className="font-mono text-xs font-bold text-muted-foreground group-hover:text-foreground py-4 px-8 sticky left-0 bg-background z-10 group-hover:bg-accent/50 transition-colors">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-1.5 rounded-full bg-primary/40 group-hover:scale-150 transition-transform" />
                            {p.action}
                          </div>
                        </TableCell>
                        {roles.map((role) => (
                          <TableCell key={role} className="text-center py-4 px-4">
                            <div className="flex justify-center">
                              <Switch
                                checked={hasAccess(role, module, p.action)}
                                onCheckedChange={() => handleToggle(role, module, p.action)}
                                className="data-[state=checked]:bg-emerald-500"
                              />
                            </div>
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="glass-card border-emerald-500/20 bg-emerald-500/5 rounded-3xl p-6">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-500">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-black uppercase tracking-widest text-emerald-500">Auto-Persistence</h4>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Toggles are saved instantly to the database. No manual save required. Changes reflect for users on next reload.
              </p>
            </div>
          </div>
        </Card>

        <Card className="glass-card border-rose-500/20 bg-rose-500/5 rounded-3xl p-6">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-xl bg-rose-500/20 flex items-center justify-center text-rose-500">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-black uppercase tracking-widest text-rose-500">High Risk Area</h4>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Revoking permissions from roles like 'main_admin' can lock out access. Handle with extreme caution.
              </p>
            </div>
          </div>
        </Card>

        <Card className="glass-card border-blue-500/20 bg-blue-500/5 rounded-3xl p-6">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-xl bg-blue-500/20 flex items-center justify-center text-blue-500">
              <Info className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-black uppercase tracking-widest text-blue-500">RBAC Override</h4>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                User-specific overrides take precedence over these role-based settings. Check user profiles for details.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
