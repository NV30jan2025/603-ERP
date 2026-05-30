"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { MoreHorizontal, Pencil, Trash2, Briefcase, MapPin, Globe, Mail, Users, CalendarCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { EmployeeDialog } from "./employee-dialog";
import { deleteEmployee } from "@/app/actions/employees";
import { toast } from "sonner";
import { PermissionGate } from "@/components/shared/permission-gate";
import { cn } from "@/lib/utils";

function EmployeeActions({
  employee,
  onRefresh,
}: {
  employee: any;
  onRefresh: () => void;
}) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const navigate = useNavigate();

  const handleDelete = async () => {
    if (!confirm("CRITICAL: Are you sure you want to decommission this professional record? This action is logged.")) return;
    try {
      await deleteEmployee(employee.id);
      toast.success("Professional record decommissioned successfully");
      onRefresh();
    } catch (error) {
      toast.error("SYSTEM ERROR: Failed to purge record");
    }
  };

  const handleOpenEditDialog = () => {
    setIsEditDialogOpen(true);
  };

  return (
    <>
      <EmployeeDialog
        employee={employee}
        onSuccess={onRefresh}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        trigger={null}
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-10 w-10 p-0 cursor-pointer rounded-2xl hover:bg-white/5 text-muted-foreground hover:text-white transition-all border border-transparent hover:border-white/10">
            <span className="sr-only">Open management menu</span>
            <MoreHorizontal className="h-5 w-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[220px] glass-card premium-border p-2 bg-[#030712]/95 backdrop-blur-xl">
          <div className="px-2 py-2 mb-1">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Node Control</p>
            <p className="text-[9px] text-muted-foreground font-medium">Access protocols for {employee.users?.full_name}</p>
          </div>

          <DropdownMenuSeparator className="bg-white/5" />

          <DropdownMenuItem
            onClick={() => handleOpenEditDialog()}
            className="cursor-pointer rounded-xl font-bold text-[11px] gap-3 py-2.5 uppercase tracking-wider hover:bg-primary/10 hover:text-primary transition-colors"
          >
            <Pencil className="h-4 w-4" />
            Update Profile
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => navigate(`/dashboard/attendance?tab=history&employee=${encodeURIComponent(employee.users?.full_name || "")}`)}
            className="cursor-pointer rounded-xl font-bold text-[11px] gap-3 py-2.5 uppercase tracking-wider hover:bg-white/5 transition-colors"
          >
            <CalendarCheck className="h-4 w-4 text-emerald-400" />
            Attendance View
          </DropdownMenuItem>

          <PermissionGate minRole="main_admin">
            <DropdownMenuItem 
              onClick={() => navigate(`/dashboard/settings?tab=permissions&user=${employee.user_id}`)}
              className="cursor-pointer rounded-xl font-bold text-[11px] gap-3 py-2.5 uppercase tracking-wider hover:bg-white/5 transition-colors"
            >
              <Users className="h-4 w-4 text-indigo-400" />
              Manage Access
            </DropdownMenuItem>
          </PermissionGate>

          <PermissionGate permission="employees:delete">
            <DropdownMenuSeparator className="bg-white/5" />
            <DropdownMenuItem onClick={handleDelete} className="text-red-400 focus:text-red-500 cursor-pointer rounded-xl font-bold text-[11px] gap-3 py-2.5 uppercase tracking-wider focus:bg-red-500/10">
              <Trash2 className="h-4 w-4" />
              Decommission
            </DropdownMenuItem>
          </PermissionGate>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

export const getColumns = (onRefresh: () => void): ColumnDef<any>[] => [
  {
    accessorKey: "users.full_name",
    id: "name",
    header: "Professional Identity",
    cell: ({ row }) => {
      const name = row.original.users?.full_name || "Unknown Identity";
      const email = row.original.users?.email || "N/A";
      const initials = name.split(" ").map((n: string) => n[0]).join("").toUpperCase();
      const isActive = row.original.is_active;
      
      return (
        <div className="flex items-center gap-4 py-2 group">
          <div className="relative">
            <div className={cn(
              "h-12 w-12 rounded-2xl flex items-center justify-center text-white font-black text-xs shadow-2xl transition-all duration-500 group-hover:scale-110 group-hover:rotate-3",
              isActive 
                ? "primary-gradient shadow-primary/20 ring-2 ring-primary/20" 
                : "bg-slate-800 shadow-none grayscale border border-white/10"
            )}>
              {initials}
            </div>
            {isActive && (
              <div className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-emerald-500 border-2 border-[#030712] shadow-lg shadow-emerald-500/50 animate-pulse" />
            )}
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-black text-sm tracking-tight text-foreground dark:text-white group-hover:text-primary transition-colors duration-300 uppercase">
              {name}
            </span>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground/60 font-bold uppercase tracking-widest">
              <Mail className="h-3 w-3 text-primary/50" />
              {email}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "department",
    header: "Strategic Unit",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1">
        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-3 py-1 rounded-xl font-black text-[9px] uppercase tracking-[0.15em] w-fit">
          {row.getValue("department")}
        </Badge>
        <span className="text-[9px] text-muted-foreground/40 font-bold uppercase tracking-widest px-1">
          Internal Division
        </span>
      </div>
    ),
  },
  {
    accessorKey: "designation",
    header: "Functional Role",
    cell: ({ row }) => (
      <div className="flex items-center gap-3 group">
        <div className="h-8 w-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center transition-colors group-hover:border-primary/30 group-hover:bg-primary/5">
          <Briefcase className="h-3.5 w-3.5 text-primary/70" />
        </div>
        <div className="flex flex-col">
          <span className="text-[11px] font-black text-foreground/90 dark:text-white/90 uppercase tracking-wider">
            {row.getValue("designation")}
          </span>
          <span className="text-[9px] text-muted-foreground/50 font-bold uppercase tracking-tighter">
            Operational Title
          </span>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "locations.name",
    header: "Deployment Node",
    cell: ({ row }) => {
      const location = row.original.locations?.name;
      return (
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-xl bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-center">
            <MapPin className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <div className="flex flex-col">
            <span className={cn(
              "text-[11px] font-black uppercase tracking-wider",
              location ? "text-foreground/90 dark:text-white/90" : "text-muted-foreground/40 italic"
            )}>
              {location || "Global Core"}
            </span>
            <span className="text-[9px] text-muted-foreground/50 font-bold uppercase tracking-tighter">
              {location ? "Stationed" : "Distributed"}
            </span>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "join_date",
    header: "Service Tenure",
    cell: ({ row }) => {
      const dateStr = row.getValue("join_date") as string;
      if (!dateStr) return (
        <div className="flex items-center gap-2 opacity-30">
          <Globe className="h-3 w-3" />
          <span className="text-[9px] uppercase font-black tracking-widest">Pending Sync</span>
        </div>
      );
      
      return (
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-black text-foreground/90 dark:text-white/90 uppercase tracking-wider">
            {format(new Date(dateStr), "MMM yyyy")}
          </span>
          <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground/50 font-bold uppercase tracking-tighter">
            <span className="h-1 w-1 rounded-full bg-primary/40" />
            Active Since {format(new Date(dateStr), "do")}
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "is_active",
    header: "Node Pulse",
    cell: ({ row }) => {
      const isActive = !!row.getValue("is_active");
      return (
        <div className={cn(
          "inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl border transition-all duration-500",
          isActive 
            ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-400 shadow-[0_0_15px_-5px_rgba(16,185,129,0.3)]" 
            : "bg-slate-500/5 border-slate-500/20 text-slate-400 grayscale"
        )}>
          <div className="relative flex h-2 w-2">
            {isActive && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
            <span className={cn("relative inline-flex rounded-full h-2 w-2", isActive ? "bg-emerald-500" : "bg-slate-500")}></span>
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em]">
            {isActive ? "Operational" : "Offline"}
          </span>
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const employee = row.original;
      return <EmployeeActions employee={employee} onRefresh={onRefresh} />;
    },
  },
];
