"use client";

import { ColumnDef } from "@tanstack/react-table";
import { 
  Building2, 
  MapPin, 
  Users, 
  Phone, 
  MoreHorizontal, 
  Edit, 
  Trash2, 
  Mail, 
  Globe,
  Activity,
  ChevronRight,
  ShieldCheck,
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { PermissionGate } from "@/components/shared/permission-gate";
import { type DbLocation } from "@/types";
import { deleteLocation } from "@/app/actions/locations";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const getColumns = (onSuccess: () => void, onEdit: (location: DbLocation) => void): ColumnDef<DbLocation>[] => [
  {
    accessorKey: "name",
    header: "Facility Identity",
    cell: ({ row }) => {
      const loc = row.original;
      return (
        <div className="flex items-center gap-4 py-2">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-tr from-primary/40 to-indigo-500/40 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-500" />
            <div className="relative h-14 w-14 rounded-2xl bg-white dark:bg-slate-900 flex items-center justify-center border border-white/20 shadow-2xl overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
              <Building2 className="h-7 w-7 text-primary relative z-10" />
            </div>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-[1000] text-sm tracking-tight text-foreground uppercase tracking-[0.05em]">{loc.name}</span>
              {loc.is_active && (
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/5 border border-indigo-500/10">
                <MapPin className="h-2.5 w-2.5 text-indigo-500" />
                <span className="text-[10px] font-black text-indigo-500/80 uppercase tracking-tighter">
                  {loc.city}
                </span>
              </div>
              <span className="text-[10px] font-black text-muted-foreground/30">•</span>
              <span className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-tighter italic">
                {loc.state}
              </span>
            </div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "capacity",
    header: "Seat Utilization",
    cell: ({ row }) => {
      const capacity = row.original.capacity ?? 0;
      const occupied = row.original.occupied_seats ?? 0;
      const pct = capacity > 0 ? Math.min(Math.round((occupied / capacity) * 100), 100) : 0;
      const barColor =
        pct >= 90 ? "from-red-500 to-rose-500"
        : pct >= 70 ? "from-amber-500 to-orange-400"
        : "from-emerald-500 to-indigo-500";

      return (
        <div className="flex items-center gap-4">
          <div className="flex flex-col min-w-[100px]">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-[1000] tracking-tighter leading-none">{occupied}</span>
              <span className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">/</span>
              <span className="text-sm font-[1000] text-muted-foreground/50">{capacity}</span>
              <span className="text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest">seats</span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-2 overflow-hidden border border-black/5 dark:border-white/5">
              <div
                className={cn("h-full bg-gradient-to-r rounded-full transition-all duration-700 shadow-sm", barColor)}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-[9px] font-black text-muted-foreground/40 uppercase tracking-widest mt-0.5">{pct}% utilized</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center border border-border/40 shadow-inner">
            <Users className={cn("h-4 w-4", pct >= 90 ? "text-red-400" : pct >= 70 ? "text-amber-400" : "text-emerald-400")} />
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "phone",
    header: "Contact Matrix",
    cell: ({ row }) => {
      const loc = row.original;
      return (
        <div className="space-y-2">
          {loc.phone && (
            <div className="flex items-center gap-2 group/phone cursor-pointer">
              <div className="h-6 w-6 rounded-lg bg-primary/5 flex items-center justify-center border border-primary/10 group-hover/phone:bg-primary/20 group-hover/phone:border-primary/30 transition-all">
                <Phone className="h-3 w-3 text-primary" />
              </div>
              <span className="text-[11px] font-black tracking-tight text-foreground/70 group-hover/phone:text-primary transition-colors">{loc.phone}</span>
            </div>
          )}
          {loc.email && (
            <div className="flex items-center gap-2 group/email cursor-pointer">
              <div className="h-6 w-6 rounded-lg bg-indigo-500/5 flex items-center justify-center border border-indigo-500/10 group-hover/email:bg-indigo-500/20 group-hover/email:border-indigo-500/30 transition-all">
                <Mail className="h-3 w-3 text-indigo-500" />
              </div>
              <span className="text-[10px] font-bold text-muted-foreground/60 truncate max-w-[140px] group-hover/email:text-indigo-500 transition-colors">{loc.email}</span>
            </div>
          )}
          {!loc.phone && !loc.email && (
            <div className="flex items-center gap-2 opacity-30">
              <ShieldCheck className="h-4 w-4 text-muted-foreground" />
              <span className="text-[10px] font-black uppercase tracking-widest">No Protocol</span>
            </div>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "is_active",
    header: "Node Pulse",
    cell: ({ row }) => {
      const active = row.original.is_active;
      return (
        <div className="flex items-center">
          <div className={cn(
            "flex items-center gap-2.5 px-4 py-1.5 rounded-2xl border-2 transition-all duration-500",
            active 
              ? "bg-emerald-500/5 text-emerald-600 border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.05)]" 
              : "bg-slate-100 text-slate-400 border-slate-200 opacity-60"
          )}>
            <div className={cn(
              "h-2 w-2 rounded-full",
              active ? "bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-slate-300"
            )} />
            <span className="text-[10px] font-[1000] uppercase tracking-[0.15em]">
              {active ? "Operational" : "Offline"}
            </span>
          </div>
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const loc = row.original;

      const handleDelete = async () => {
        if (!confirm(`Relinquish control of "${loc.name}"? This action is irreversible.`)) return;
        try {
          await deleteLocation(loc.id);
          toast.success("Facility decommissioned successfully");
          onSuccess();
        } catch (error: any) {
          toast.error(error.message || "Decommissioning sequence failed");
        }
      };

      return (
        <div className="flex justify-end pr-4">
          <PermissionGate permission="locations:update">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-2xl hover:bg-primary/10 hover:text-primary transition-all duration-300 group">
                  <MoreHorizontal className="h-5 w-5 transition-transform group-hover:scale-110" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 glass-card border-white/10 shadow-2xl p-2 animate-in zoom-in-95 duration-200">
                <DropdownMenuLabel className="text-[10px] font-[1000] uppercase tracking-[0.2em] text-muted-foreground/40 px-3 py-3">
                  Node Control Protocol
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-white/5 mx-2" />
                <DropdownMenuItem 
                  className="gap-3 cursor-pointer py-3 rounded-xl focus:bg-primary/10 focus:text-primary group"
                  onClick={() => onEdit(loc)}
                >
                  <div className="h-10 w-10 rounded-xl bg-primary/5 flex items-center justify-center group-focus:bg-primary/20 transition-all group-hover:scale-110">
                    <Edit className="h-4 w-4" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-black tracking-tight">Modify Specs</span>
                    <span className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-tighter">Update Node Data</span>
                  </div>
                </DropdownMenuItem>
                
                <DropdownMenuItem className="gap-3 cursor-pointer py-3 rounded-xl focus:bg-indigo-500/10 focus:text-indigo-500 group">
                  <div className="h-10 w-10 rounded-xl bg-indigo-500/5 flex items-center justify-center group-focus:bg-indigo-500/20 transition-all group-hover:scale-110">
                    <Activity className="h-4 w-4" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-black tracking-tight">Performance Audit</span>
                    <span className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-tighter">Analyze Load Metrics</span>
                  </div>
                </DropdownMenuItem>

                <DropdownMenuSeparator className="bg-white/5 mx-2" />
                
                <PermissionGate permission="locations:delete">
                  <DropdownMenuItem 
                    className="gap-3 cursor-pointer py-3 rounded-xl focus:bg-destructive/10 focus:text-destructive group"
                    onClick={handleDelete}
                  >
                    <div className="h-10 w-10 rounded-xl bg-destructive/5 flex items-center justify-center group-focus:bg-destructive/20 transition-all group-hover:scale-110">
                      <Trash2 className="h-4 w-4" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-sm font-black tracking-tight text-destructive/80">Decommission</span>
                      <span className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-tighter">Permanent Removal</span>
                    </div>
                  </DropdownMenuItem>
                </PermissionGate>
              </DropdownMenuContent>
            </DropdownMenu>
          </PermissionGate>
        </div>
      );
    },
  },
];
