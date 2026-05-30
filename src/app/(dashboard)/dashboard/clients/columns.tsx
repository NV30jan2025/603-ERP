"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { 
  MoreHorizontal, 
  Pencil, 
  Trash2, 
  Building2, 
  MapPin, 
  Calendar, 
  ExternalLink, 
  ShieldCheck,
  Mail,
  Zap,
  Clock,
  CheckCircle2,
  AlertTriangle
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ClientDialog } from "./client-dialog";
import { deleteClient } from "@/app/actions/clients";
import { toast } from "sonner";
import { PermissionGate } from "@/components/shared/permission-gate";
import { cn } from "@/lib/utils";

export const getColumns = (onRefresh: () => void): ColumnDef<any>[] => [
  {
    accessorKey: "company_name",
    header: "Corporate Identity",
    cell: ({ row }) => (
      <div className="flex items-center gap-4 py-1">
        <div className="relative group">
          <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary transition-all group-hover:scale-110 group-hover:rotate-3 shadow-sm border border-primary/20">
            <Building2 className="h-6 w-6" />
          </div>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="font-bold text-sm tracking-tight group-hover:text-primary transition-colors">
            {row.getValue("company_name")}
          </span>
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
            <Mail className="h-3 w-3 opacity-60" />
            {row.original.users?.email || "No Primary Email"}
          </div>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "locations.name",
    header: "Assigned Hub",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-xs font-bold tracking-tight">
          <div className="h-6 w-6 rounded-lg bg-primary/5 flex items-center justify-center border border-primary/10">
            <MapPin className="h-3 w-3 text-primary" />
          </div>
          {row.original.locations?.name || (
            <span className="text-muted-foreground/60 italic font-medium">Multi-Hub / Global</span>
          )}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "plan_type",
    header: "Service Plan",
    cell: ({ row }) => {
      const plan = String(row.getValue("plan_type") || "Standard");
      return (
        <Badge className="bg-primary/5 text-primary border-primary/20 font-black uppercase tracking-widest text-[10px] px-3 py-1 rounded-lg flex items-center gap-1.5 w-fit">
          <Zap className="h-3 w-3 fill-primary/20" />
          {plan}
        </Badge>
      );
    },
  },
  {
    accessorKey: "end_date",
    header: "Membership Cycle",
    cell: ({ row }) => {
      const date = row.getValue("end_date");
      if (!date) return <span className="text-muted-foreground/40 text-[10px] font-black uppercase tracking-widest">Permanent Member</span>;
      
      const renewalDate = new Date(date as string);
      const isSoon = renewalDate < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const isExpired = renewalDate < new Date();
      
      return (
        <div className="flex flex-col gap-1">
          <div className={cn(
            "flex items-center gap-1.5 text-xs font-bold",
            isExpired ? "text-rose-600" : isSoon ? "text-amber-600" : "text-foreground/80"
          )}>
            {isExpired ? <AlertTriangle className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
            {format(renewalDate, "MMM d, yyyy")}
          </div>
          <span className="text-[10px] text-muted-foreground/50 font-medium uppercase tracking-tighter ml-5">
            Renewal Deadline
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: "is_active",
    header: "Status",
    cell: ({ row }) => {
      const isActive = row.getValue("is_active");
      return (
        <Badge 
          className={cn(
            "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border shadow-sm",
            isActive 
              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" 
              : "bg-slate-500/10 text-slate-600 border-slate-500/20"
          )}
        >
          <div className={cn("h-1.5 w-1.5 rounded-full mr-2", isActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400")} />
          {isActive ? "Active Account" : "Suspended"}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const client = row.original;

      const handleDelete = async () => {
        if (!confirm("Are you sure you want to purge this client record?")) return;
        try {
          await deleteClient(client.id);
          toast.success("Client account purged from registry");
          onRefresh();
        } catch (error) {
          toast.error("System error: Failed to purge account");
        }
      };

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 w-10 p-0 cursor-pointer rounded-xl hover:bg-primary/5 text-muted-foreground hover:text-primary transition-all">
              <span className="sr-only">Open account menu</span>
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[220px] glass-card premium-border p-2">
            <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-2 py-1.5">
              Account Management
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/5" />
            
            <ClientDialog 
              client={client} 
              onSuccess={onRefresh} 
              trigger={
                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer rounded-lg font-bold text-xs gap-2 py-2">
                  <Pencil className="h-4 w-4 text-primary" />
                  Modify Profile
                </DropdownMenuItem>
              }
            />

            <DropdownMenuItem className="cursor-pointer rounded-lg font-bold text-xs gap-2 py-2">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              Access Controls
            </DropdownMenuItem>

            <DropdownMenuItem className="cursor-pointer rounded-lg font-bold text-xs gap-2 py-2">
              <ExternalLink className="h-4 w-4 text-indigo-500" />
              Member Portal
            </DropdownMenuItem>

            <PermissionGate permission="clients:delete">
              <DropdownMenuSeparator className="bg-white/5" />
              <DropdownMenuItem onClick={handleDelete} className="text-red-500 focus:text-red-600 cursor-pointer rounded-lg font-bold text-xs gap-2 py-2 focus:bg-red-500/5">
                <Trash2 className="h-4 w-4" />
                Purge Account
              </DropdownMenuItem>
            </PermissionGate>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
