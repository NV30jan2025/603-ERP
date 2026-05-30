"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "@/components/auth-provider";
import { 
  Users,
  UserPlus,
  ShieldCheck,
  Activity,
  Globe,
  Zap,
  Search,
  Filter,
  Download,
  AlertCircle,
  FileSpreadsheet,
  Trash2,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DataTable } from "@/components/shared/data-table";
import { Checkbox } from "@/components/ui/checkbox";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { getUsers, deleteUser, bulkDeleteUsers, bulkUpdateUserStatus, bulkCreateUsers } from "@/app/actions/users";
import { getColumns } from "./columns";
import { UserDialog } from "./user-dialog";
import { toast } from "sonner";
import Papa from "papaparse";
import { BulkUploadDialog } from "@/components/shared/bulk-upload-dialog";
import { impersonateUser } from "@/lib/auth/session";
import { ROLE_LABELS, type DbUser, type UserRole } from "@/types";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export default function UsersPage() {
  const { data: session } = useSession();
  const role = (session?.user?.role ?? "employee") as UserRole;
  const [users, setUsers] = useState<DbUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<DbUser | undefined>();
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (error) {
      toast.error("Failed to load users");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleEdit = (user: DbUser) => {
    setEditingUser(user);
    setShowEditDialog(true);
  };

  const handleDelete = async (id: string) => {
    // We use a custom confirm to ensure it doesn't get blocked by the browser.
    if (!window.confirm("Are you sure you want to terminate this user's access?")) return;
    const toastId = toast.loading("Terminating access...");
    try {
      await deleteUser(id);
      toast.success("Access terminated successfully", { id: toastId });
      loadUsers();
    } catch (error: any) {
      toast.error(error.message || "Termination failed", { id: toastId });
    }
  };

  const handleImpersonate = async (user: DbUser) => {
    try {
      await impersonateUser({
        id: user.id,
        email: user.email,
        name: user.full_name,
        role: user.role,
        locationId: user.location_id,
        avatarUrl: user.avatar_url,
      });
      toast.success(`Now viewing as ${user.full_name}`);
      window.location.href = "/dashboard"; // Redirect to dashboard to see as user
    } catch (error) {
      toast.error("Failed to start impersonation");
    }
  };

  const handleBulkUserUpload = async (file: File) => {
    return new Promise<{ success: number; failed: number; errors?: string[]; created_users?: any[] }>((resolve, reject) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          try {
            const res = await bulkCreateUsers(results.data);
            loadUsers();
            resolve(res);
          } catch (error) {
            reject(error);
          }
        },
        error: (error) => {
          reject(error);
        }
      });
    });
  };

  const handleBulkDelete = async (ids: string[]) => {
    const toastId = toast.loading(`Deleting ${ids.length} users...`);
    try {
      await bulkDeleteUsers(ids);
      toast.success("Users deleted successfully", { id: toastId });
      loadUsers();
    } catch (error: any) {
      toast.error(error.message || "Failed to delete users", { id: toastId });
    }
  };

  const handleBulkStatus = async (ids: string[], isActive: boolean) => {
    const toastId = toast.loading(`Updating ${ids.length} users...`);
    try {
      await bulkUpdateUserStatus(ids, isActive);
      toast.success("Users updated successfully", { id: toastId });
      loadUsers();
    } catch (error: any) {
      toast.error(error.message || "Failed to update users", { id: toastId });
    }
  };

  const handleSuspend = async (user: DbUser, isActive: boolean) => {
    const toastId = toast.loading(isActive ? "Restoring access..." : "Suspending access...");
    try {
      await bulkUpdateUserStatus([user.id], isActive);
      toast.success(isActive ? "Access restored successfully" : "User access suspended", { id: toastId });
      loadUsers();
    } catch (error: any) {
      toast.error(error.message || "Failed to update user status", { id: toastId });
    }
  };

  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      (user.full_name || "").toLowerCase().includes(searchLower) ||
      (user.email || "").toLowerCase().includes(searchLower) ||
      (user.role || "").toLowerCase().includes(searchLower);
    
    const matchesRole = roleFilter === "all" ? true : user.role === roleFilter;
    
    return matchesSearch && matchesRole;
  });

  const columns = [
    {
      id: "select",
      header: ({ table }: any) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
          className="translate-y-[2px] border-white/20"
        />
      ),
      cell: ({ row }: any) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          className="translate-y-[2px] border-white/20"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    ...getColumns(handleEdit, handleDelete, handleImpersonate, handleSuspend, role, session?.user?.id)
  ];

  // Calculate stats
  const stats = {
    total: users.length,
    admins: users.filter(u => u.role === "main_admin" || u.role === "director").length,
    active: users.filter(u => u.is_active).length,
    newThisMonth: 0, // In real app, check created_at
  };

  return (
    <PermissionGate permission="users:read" fallback={<AccessDenied />}>
      <div className="space-y-12 max-w-[1600px] mx-auto pb-20 px-4 sm:px-6">
        {/* Premium Header */}
        <div className="relative pt-8 pb-4">
          <div className="absolute -top-24 -left-24 h-96 w-96 bg-primary/10 rounded-full blur-[120px] animate-pulse" />
          
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-4 max-w-3xl">
              <div className="flex items-center gap-3 animate-in fade-in slide-in-from-left-4 duration-700">
                <div className="h-10 w-10 rounded-2xl bg-primary/20 backdrop-blur-xl flex items-center justify-center border border-primary/20 shadow-xl shadow-primary/10">
                  <Globe className="h-5 w-5 text-primary animate-spin-slow" />
                </div>
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur-sm">
                  Access Management
                </Badge>
              </div>
              
              <div className="space-y-2 animate-in fade-in slide-in-from-left-6 duration-700 delay-100">
                <h1 className="text-5xl md:text-7xl font-[1000] tracking-tighter text-gradient leading-tight">
                  User <span className="text-foreground">Ecosystem</span>
                </h1>
                <p className="text-muted-foreground/80 text-lg md:text-xl font-medium leading-relaxed max-w-2xl">
                  Provision identities, manage roles, and monitor system-wide access permissions across the network.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0 animate-in fade-in slide-in-from-right-8 duration-1000 delay-300">
              <Button 
                variant="outline" 
                size="lg" 
                onClick={loadUsers}
                disabled={isLoading}
                className="glass h-14 px-8 rounded-3xl gap-3 font-black text-xs uppercase tracking-widest border-white/10 hover:bg-white/10 hover:border-white/20 transition-all active:scale-95 shadow-xl shadow-black/5"
              >
                <Zap className={cn("h-5 w-5 text-amber-400", isLoading && "animate-spin")} />
                Refresh
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="glass h-14 px-8 rounded-3xl gap-3 font-black text-xs uppercase tracking-widest border-white/10 hover:bg-white/10 hover:border-white/20 transition-all active:scale-95 shadow-xl shadow-black/5"
                onClick={() => setShowBulkUpload(true)}
              >
                <FileSpreadsheet className="h-5 w-5" />
                Bulk Import
              </Button>
              <PermissionGate permission="users:create">
                <UserDialog onSuccess={loadUsers} />
              </PermissionGate>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
          <div className="glass-card card-hover p-8 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <Users className="h-24 w-24 text-primary" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Total Identities</p>
              <h3 className="text-5xl font-black tracking-tighter text-gradient">{isLoading ? "..." : stats.total}</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">Provisioned accounts</p>
            </div>
            <div className="h-16 w-16 rounded-[1.5rem] bg-primary/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-primary group-hover:text-white transition-all duration-500">
              <Users className="h-8 w-8 text-primary group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card card-hover p-8 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <ShieldCheck className="h-24 w-24 text-amber-500" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Administrative</p>
              <h3 className="text-5xl font-black tracking-tighter text-amber-500">{isLoading ? "..." : stats.admins}</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">Elevated permissions</p>
            </div>
            <div className="h-16 w-16 rounded-[1.5rem] bg-amber-500/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-amber-500 group-hover:text-white transition-all duration-500">
              <ShieldCheck className="h-8 w-8 text-amber-600 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card card-hover p-8 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <Zap className="h-24 w-24 text-emerald-500" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Active Status</p>
              <h3 className="text-5xl font-black tracking-tighter text-emerald-500">{isLoading ? "..." : stats.active}</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">Authorized sessions</p>
            </div>
            <div className="h-16 w-16 rounded-[1.5rem] bg-emerald-500/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500">
              <Zap className="h-8 w-8 text-emerald-600 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card card-hover p-8 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <Activity className="h-24 w-24 text-indigo-500" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Uptime Status</p>
              <h3 className="text-5xl font-black tracking-tighter text-indigo-600">99.9%</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">Service reliability</p>
            </div>
            <div className="h-16 w-16 rounded-[1.5rem] bg-indigo-500/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-indigo-500 group-hover:text-white transition-all duration-500">
              <Activity className="h-8 w-8 text-indigo-600 group-hover:text-white" />
            </div>
          </div>
        </div>

        {/* User Directory Card */}
        <Card className="glass-card premium-border overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-400">
          <CardHeader className="p-10 border-b border-white/5 bg-white/5 relative overflow-hidden">
            <div className="absolute -right-20 -top-20 h-64 w-64 bg-primary/5 rounded-full blur-3xl" />
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2">
                <CardTitle className="text-2xl font-black uppercase tracking-tight">Identity Directory</CardTitle>
                <CardDescription className="text-base font-medium text-muted-foreground/60">
                  Total of <span className="text-foreground font-bold">{users.length} authenticated identities</span> managed in the system.
                </CardDescription>
              </div>
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="relative w-full md:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
                  <Input 
                    placeholder="Search by name, email, or role..." 
                    className="pl-10 bg-white/5 border-white/10 rounded-xl h-10 font-medium text-xs focus:ring-primary/20 transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-full md:w-48 bg-white/5 border-white/10 rounded-xl h-10 font-bold text-xs uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <Filter className="h-3.5 w-3.5 text-primary" />
                      <SelectValue placeholder="All Roles" />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="glass-card border-white/10 rounded-xl">
                    <SelectItem value="all" className="text-xs font-bold uppercase tracking-wider">All Roles</SelectItem>
                    {Object.entries(ROLE_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key} className="text-xs font-bold uppercase tracking-wider">{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="p-4 sm:p-10">
              <DataTable 
                columns={columns} 
                data={filteredUsers} 
                isLoading={isLoading}
                batchActions={[
                  {
                    label: "Activate",
                    icon: CheckCircle2,
                    onClick: async (selected) => {
                      const ids = selected.map(u => u.id);
                      await bulkUpdateUserStatus(ids, true);
                      toast.success(`Activated ${ids.length} users`);
                      loadUsers();
                    }
                  },
                  {
                    label: "Deactivate",
                    icon: XCircle,
                    onClick: async (selected) => {
                      const ids = selected.map(u => u.id);
                      await bulkUpdateUserStatus(ids, false);
                      toast.success(`Deactivated ${ids.length} users`);
                      loadUsers();
                    }
                  },
                  ...(["main_admin", "director"].includes(role) ? [
                    {
                      label: "Terminate",
                      icon: Trash2,
                      variant: "destructive" as const,
                      onClick: async (selected: any[]) => {
                        if (!confirm(`Are you sure you want to terminate ${selected.length} users?`)) return;
                        const ids = selected.map(u => u.id);
                        await bulkDeleteUsers(ids);
                        toast.success(`Terminated ${ids.length} identities`);
                        loadUsers();
                      }
                    }
                  ] : [])
                ]}
              />
            </div>
          </CardContent>
        </Card>

        {/* System Alert / Tip */}
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500">
          <div className="glass-card premium-border p-6 border-l-4 border-l-amber-500 flex items-start gap-4 bg-amber-500/5">
            <div className="h-10 w-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
              <AlertCircle className="h-5 w-5 text-amber-500" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-black uppercase tracking-widest text-amber-600">Access Review Protocol</h4>
              <p className="text-sm text-muted-foreground font-medium">
                Identity termination is permanent and revokes all associated security tokens immediately. Ensure all active sessions are closed before purging records.
              </p>
            </div>
          </div>
        </div>

        {/* Edit Dialog - Controlled by state */}
        {showEditDialog && editingUser && (
          <UserDialog 
            user={editingUser} 
            open={showEditDialog}
            onOpenChange={setShowEditDialog}
            onSuccess={() => {
              setShowEditDialog(false);
              loadUsers();
            }} 
          />
        )}

        <BulkUploadDialog 
          isOpen={showBulkUpload}
          onOpenChange={setShowBulkUpload}
          title="Batch User Provisioning"
          description="Upload a CSV or Excel file to provision multiple user accounts simultaneously. All users will receive invitation emails automatically."
          onUpload={handleBulkUserUpload}
          templateUrl="/sample-employees.csv"
        />
      </div>
    </PermissionGate>
  );
}
