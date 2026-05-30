"use client";

import * as React from "react";
import { 
  Check, 
  X, 
  Shield, 
  Search, 
  Info,
  ChevronRight,
  Filter,
  Lock,
  Unlock,
  RefreshCw,
  Fingerprint,
  Zap,
  Activity,
  Terminal,
  ShieldAlert,
  ShieldCheck,
  Eye,
  Key
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ROLE_LABELS, ROLE_HIERARCHY, type UserRole } from "@/types";
import { getPermissionsCatalog, getRolePermissions, toggleRolePermission } from "@/app/actions/system";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const ROLES: UserRole[] = [
  "main_admin",
  "director",
  "manager",
  "hr",
  "community_manager",
  "employee",
  "client"
];

export function PermissionMatrix() {
  const [catalog, setCatalog] = React.useState<{ module: string; action: string }[]>([]);
  const [mappings, setMappings] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [updating, setUpdating] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [cat, maps] = await Promise.all([
        getPermissionsCatalog(),
        getRolePermissions()
      ]);
      setCatalog(cat || []);
      setMappings(maps || []);
    } catch (error: any) {
      toast.error("Security Mesh Synchronization Failed: " + error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const hasPermission = (role: string, module: string, action: string) => {
    return mappings.some(m => 
      m.role === role && 
      m.permission &&
      m.permission.module === module && 
      m.permission.action === action
    );
  };

  const handleToggle = async (role: string, module: string, action: string) => {
    const currentState = hasPermission(role, module, action);
    const key = `${role}-${module}-${action}`;
    
    setUpdating(key);
    try {
      await toggleRolePermission(role, module, action, !currentState);
      
      // Optimistic update
      if (!currentState) {
        setMappings([...mappings, { role, permission: { module, action } }]);
      } else {
        setMappings(mappings.filter(m => 
          !(m.role === role && m.permission.module === module && m.permission.action === action)
        ));
      }
      
      toast.success(`Access ${!currentState ? 'Granted' : 'Revoked'}: ${module}:${action} for ${ROLE_LABELS[role as UserRole]}`);
    } catch (error: any) {
      toast.error("Authorization Update Failed: " + error.message);
    } finally {
      setUpdating(null);
    }
  };

  const filteredCatalog = catalog.filter(p => {
    const moduleStr = p?.module || "";
    const actionStr = p?.action || "";
    const searchLower = search.toLowerCase();
    return moduleStr.toLowerCase().includes(searchLower) || 
           actionStr.toLowerCase().includes(searchLower);
  });

  const groupedCatalog = filteredCatalog.reduce((acc, curr) => {
    if (curr && curr.module) {
      if (!acc[curr.module]) acc[curr.module] = [];
      acc[curr.module].push(curr);
    }
    return acc;
  }, {} as Record<string, typeof catalog>);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-6">
        <div className="relative">
          <div className="absolute -inset-4 bg-primary/20 rounded-full blur-2xl animate-pulse" />
          <RefreshCw className="h-12 w-12 animate-spin text-primary relative z-10" />
        </div>
        <div className="space-y-2 text-center">
          <p className="text-lg font-black uppercase tracking-[0.3em] text-white animate-pulse">
            Synchronizing Security Mesh
          </p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
            Fetching RBAC Catalog & Role Mappings...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-1000">
      {/* Search and Action Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-center gap-6 bg-white/[0.02] border border-white/10 p-6 rounded-[2rem] backdrop-blur-3xl shadow-2xl">
        <div className="relative flex-1 w-full lg:max-w-2xl group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-rose-500/20 rounded-2xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-700" />
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <input 
            placeholder="Search permissions by module or action signature..." 
            className="pl-12 h-14 w-full bg-background/40 border border-white/10 focus:border-primary/50 focus:ring-primary/10 rounded-2xl text-lg font-medium outline-none transition-all text-white placeholder:text-muted-foreground"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            key="permission-matrix-search-input"
          />
        </div>
        
        <div className="flex items-center gap-3 shrink-0">
          <Button variant="outline" size="icon" onClick={fetchData} className="h-14 w-14 rounded-2xl bg-white/5 border-white/10 hover:bg-white/10 hover:border-primary/30 transition-all group">
            <RefreshCw className="h-5 w-5 group-hover:rotate-180 transition-transform duration-700" />
          </Button>
          <Button variant="outline" className="h-14 px-8 gap-3 rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 font-black text-xs uppercase tracking-widest transition-all">
            <Filter className="h-4 w-4 text-primary" />
            Policy Filters
          </Button>
          <Button className="h-14 px-8 gap-3 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground font-black text-xs uppercase tracking-widest shadow-xl shadow-primary/20 transition-all">
            <ShieldCheck className="h-4 w-4" />
            Audit Vault
          </Button>
        </div>
      </div>

      {/* Main Grid Card */}
      <div className="relative group/grid rounded-[2.5rem] p-1 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-rose-500/10" />
        <div className="relative bg-background/40 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] overflow-hidden shadow-3xl">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-white/[0.03]">
                <TableRow className="hover:bg-transparent border-white/10">
                  <TableHead className="w-[350px] py-10 px-10">
                    <div className="flex flex-col gap-2">
                      <span className="font-black uppercase tracking-[0.3em] text-[10px] text-muted-foreground">Functional Authority</span>
                      <h3 className="text-2xl font-black text-white tracking-tighter">Permission <span className="text-primary">Registry</span></h3>
                    </div>
                  </TableHead>
                  {ROLES.map(role => (
                    <TableHead key={role} className="text-center min-w-[140px] py-10">
                      <div className="flex flex-col items-center gap-3 group/role cursor-default">
                        <div className="space-y-1">
                          <span className="font-black uppercase tracking-tighter text-xs text-white group-hover/role:text-primary transition-colors block">
                            {ROLE_LABELS[role]}
                          </span>
                          <Badge variant="outline" className="text-[9px] h-5 font-black uppercase tracking-widest border-primary/20 bg-primary/5 text-primary">
                            {role === 'main_admin' ? 'LVL MAX' : 
                             `LVL ${String(ROLE_HIERARCHY[role]).padStart(2, '0')}`}
                          </Badge>
                        </div>
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(groupedCatalog).map(([module, perms]) => (
                  <React.Fragment key={module}>
                    {/* Module Header Row */}
                    <TableRow className="bg-white/[0.02] hover:bg-white/[0.04] border-white/5 transition-colors">
                      <TableCell colSpan={ROLES.length + 1} className="py-5 px-10">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                              <Terminal className="h-4 w-4 text-primary" />
                            </div>
                            <span className="font-black uppercase tracking-[0.4em] text-[11px] text-white/90">
                              Module: {module}
                            </span>
                          </div>
                          <Badge variant="outline" className="bg-white/5 border-white/10 text-[9px] font-bold text-muted-foreground uppercase tracking-widest px-3 py-1">
                            {perms.length} Actions
                          </Badge>
                        </div>
                      </TableCell>
                    </TableRow>
                    
                    {perms.map((p) => (
                      <TableRow key={`${p.module}:${p.action}`} className="hover:bg-white/[0.03] border-white/5 group transition-all duration-300">
                        <TableCell className="py-6 px-12 relative overflow-hidden">
                          {/* Hover highlight bar */}
                          <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary scale-y-0 group-hover:scale-y-100 transition-transform duration-500 origin-top" />
                          
                          <div className="flex flex-col gap-1">
                            <span className="text-base font-black text-white/80 group-hover:text-white transition-colors capitalize">
                              {p.action.replace(/_/g, ' ')}
                            </span>
                            <div className="flex items-center gap-2">
                              <code className="text-[10px] text-primary/60 font-black uppercase tracking-widest bg-primary/5 px-2 py-0.5 rounded">
                                {p.module}:{p.action}
                              </code>
                              {p.action === 'read' || p.action === 'view' ? (
                                <Eye className="h-3 w-3 text-muted-foreground/30" />
                              ) : (
                                <Zap className="h-3 w-3 text-rose-500/30" />
                              )}
                            </div>
                          </div>
                        </TableCell>
                        
                        {ROLES.map(role => {
                          const isAssigned = hasPermission(role, p.module, p.action);
                          const key = `${role}-${p.module}-${p.action}`;
                          const isUpdating = updating === key;
                          const isMainAdmin = role === 'main_admin';

                          return (
                            <TableCell key={role} className="text-center py-6">
                              <div className="flex justify-center items-center">
                                {isMainAdmin ? (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary cursor-help shadow-inner group-hover:scale-110 transition-transform">
                                          <Lock className="h-4 w-4" />
                                        </div>
                                      </TooltipTrigger>
                                      <TooltipContent className="bg-background/95 backdrop-blur-xl border-primary/20 text-[10px] font-bold uppercase tracking-widest p-3 shadow-2xl">
                                        Main Admin has total operational oversight
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                ) : (
                                  <div className="relative group/check">
                                    <div className={cn(
                                      "absolute -inset-2 rounded-xl blur-lg transition-opacity duration-500 opacity-0 group-hover/check:opacity-40",
                                      isAssigned ? "bg-emerald-500/30" : "bg-primary/20"
                                    )} />
                                    <Checkbox 
                                      checked={isAssigned}
                                      disabled={isUpdating}
                                      onCheckedChange={() => handleToggle(role, p.module, p.action)}
                                      className={cn(
                                        "h-7 w-7 rounded-lg transition-all duration-500 border-2 relative z-10",
                                        isAssigned 
                                          ? "bg-emerald-500 border-emerald-400 data-[state=checked]:bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)]" 
                                          : "border-white/10 hover:border-primary/50 bg-white/5"
                                      )}
                                    />
                                    {isUpdating && (
                                      <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/80 rounded-lg">
                                        <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </React.Fragment>
                ))}
                
                {catalog.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={ROLES.length + 1} className="py-32 text-center bg-white/[0.01]">
                      <div className="flex flex-col items-center gap-6 max-w-sm mx-auto">
                        <div className="relative">
                          <div className="absolute -inset-6 bg-rose-500/20 rounded-full blur-3xl" />
                          <ShieldAlert className="h-20 w-20 text-rose-500/40 relative z-10" />
                        </div>
                        <div className="space-y-2">
                          <h4 className="text-xl font-black text-white uppercase tracking-tighter">No Catalog Integrity</h4>
                          <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                            The security mesh could not identify any operational permission signatures. Verify system initialization status.
                          </p>
                        </div>
                        <Button variant="outline" onClick={fetchData} className="rounded-2xl gap-2 border-rose-500/20 text-rose-500 hover:bg-rose-500/10">
                          <RefreshCw className="h-4 w-4" />
                          Retry Handshake
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>

      {/* Security Compliance Footer */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Card className="border-primary/20 bg-primary/5 backdrop-blur-3xl rounded-[2rem] overflow-hidden group hover:bg-primary/10 transition-all duration-500">
          <CardContent className="p-8 flex items-start gap-6">
            <div className="h-16 w-16 rounded-[1.25rem] bg-primary/20 border border-primary/30 flex items-center justify-center text-primary shrink-0 shadow-2xl group-hover:scale-110 transition-transform">
              <Key className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h4 className="text-lg font-black uppercase tracking-tight text-white">Hierarchical Guardrails</h4>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                Permission propagation is strictly controlled by the central engine. Changes are applied in real-time but subject to <strong>Cascading Authorization</strong> rules.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-rose-500/20 bg-rose-500/5 backdrop-blur-3xl rounded-[2rem] overflow-hidden group hover:bg-rose-500/10 transition-all duration-500">
          <CardContent className="p-8 flex items-start gap-6">
            <div className="h-16 w-16 rounded-[1.25rem] bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-500 shrink-0 shadow-2xl group-hover:scale-110 transition-transform">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h4 className="text-lg font-black uppercase tracking-tight text-white">Security Intelligence</h4>
              <p className="text-xs text-muted-foreground font-medium leading-relaxed">
                All administrative mutations are indexed with SHA-256 fingerprinting. The <strong>Audit Vault</strong> maintains an immutable record of every access shift.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
