"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { 
  MoreHorizontal, 
  Pencil, 
  Trash2, 
  Mail, 
  Phone, 
  Shield, 
  UserCircle2,
  CheckCircle2,
  XCircle,
  Eye
} from "lucide-react";
import { useSession } from "@/components/auth-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ROLE_LABELS, type DbUser, type UserRole } from "@/types";
import { PermissionGate } from "@/components/shared/permission-gate";
import { cn } from "@/lib/utils";

const ROLE_COLORS: Record<UserRole, string> = {
  main_admin: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  director: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  manager: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  hr: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  community_manager: "bg-orange-500/10 text-orange-500 border-orange-500/20",
  employee: "bg-slate-500/10 text-slate-500 border-slate-500/20",
  client: "bg-indigo-500/10 text-indigo-500 border-indigo-500/20",
};

export const getColumns = (
  onEdit: (user: DbUser) => void,
  onDelete: (id: string) => void,
  onImpersonate: (user: DbUser) => void,
  onSuspend: (user: DbUser, isActive: boolean) => void,
  currentUserRole: UserRole,
  currentUserId?: string
): ColumnDef<DbUser>[] => [
  {
    accessorKey: "full_name",
    header: "Identity",
    cell: ({ row }) => {
      const user = row.original;
      const initials = (user.full_name || "User")
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      
      return (
        <div className="flex items-center gap-4 py-1 group">
          <div className="relative">
            <Avatar className="h-12 w-12 border-2 border-primary/10 shadow-lg transition-transform group-hover:scale-105">
              <AvatarFallback className="primary-gradient text-white font-black text-sm">
                {initials}
              </AvatarFallback>
            </Avatar>
            {user.is_active && (
              <div className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-background shadow-sm" />
            )}
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-sm tracking-tight text-foreground/90 group-hover:text-primary transition-colors">
              {user.full_name}
            </span>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
              <Mail className="h-3 w-3 opacity-70" />
              {user.email}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "role",
    header: "Access Level",
    cell: ({ row }) => {
      const role = row.original.role;
      return (
        <Badge
          variant="outline"
          className={cn(
            "text-[10px] font-black uppercase tracking-[0.1em] px-3 py-1 rounded-lg border",
            ROLE_COLORS[role]
          )}
        >
          <Shield className="h-3 w-3 mr-1.5 opacity-70" />
          {ROLE_LABELS[role]}
        </Badge>
      );
    },
  },
  {
    accessorKey: "phone",
    header: "Contact",
    cell: ({ row }) => (
      <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground/80 tracking-tight">
        <div className="h-7 w-7 rounded-lg bg-secondary/50 flex items-center justify-center border border-white/5">
          <Phone className="h-3.5 w-3.5" />
        </div>
        {row.original.phone || (
          <span className="text-[10px] uppercase font-black opacity-30">No Phone</span>
        )}
      </div>
    ),
  },
  {
    accessorKey: "is_active",
    header: "Pulse",
    cell: ({ row }) => {
      const active = row.original.is_active;
      return (
        <Badge
          variant="outline"
          className={cn(
            "text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full border shadow-sm",
            active
              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
              : "bg-slate-500/10 text-slate-500 border-slate-500/20"
          )}
        >
          <div className={cn("h-1.5 w-1.5 rounded-full mr-2", active ? "bg-emerald-500 animate-pulse" : "bg-slate-400")} />
          {active ? "Authorized" : "Revoked"}
        </Badge>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const user = row.original;
      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 w-10 p-0 cursor-pointer rounded-xl hover:bg-primary/5 text-muted-foreground hover:text-primary transition-all">
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[200px] glass-card premium-border p-2">
            <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-2 py-1.5">
              Access Controls
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/5" />
            <DropdownMenuItem 
              onClick={() => onEdit(user)}
              className="cursor-pointer rounded-lg font-bold text-xs gap-2 py-2.5"
            >
              <Pencil className="h-4 w-4 text-primary" />
              Modify Identity
            </DropdownMenuItem>
            
            {["main_admin", "director"].includes(currentUserRole) && user.id !== currentUserId && (
              <DropdownMenuItem 
                onClick={() => onImpersonate(user)}
                className="cursor-pointer rounded-lg font-bold text-xs gap-2 py-2.5"
              >
                <Eye className="h-4 w-4 text-amber-500" />
                View As User
              </DropdownMenuItem>
            )}
            {["main_admin", "director", "manager", "hr"].includes(currentUserRole) && user.id !== currentUserId && (
              <>
                <DropdownMenuSeparator className="bg-white/5" />
                <DropdownMenuItem 
                  onClick={() => {
                    onSuspend(user, !user.is_active);
                  }}
                  className={cn(
                    "cursor-pointer rounded-lg font-bold text-xs gap-2 py-2.5",
                    user.is_active ? "text-orange-500 focus:text-orange-600 focus:bg-orange-500/5" : "text-emerald-500 focus:text-emerald-600 focus:bg-emerald-500/5"
                  )}
                >
                  {user.is_active ? (
                    <><XCircle className="h-4 w-4" /> Suspend Access</>
                  ) : (
                    <><CheckCircle2 className="h-4 w-4" /> Restore Access</>
                  )}
                </DropdownMenuItem>
              </>
            )}
            {["main_admin", "director"].includes(currentUserRole) && user.id !== currentUserId && (
              <>
                <DropdownMenuSeparator className="bg-white/5" />
                <DropdownMenuItem 
                  onClick={() => {
                    // Delay the confirm dialog to allow Radix Dropdown to close and release focus
                    setTimeout(() => {
                      onDelete(user.id);
                    }, 100);
                  }}
                  className="text-red-500 focus:text-red-600 cursor-pointer rounded-lg font-bold text-xs gap-2 py-2.5 focus:bg-red-500/5"
                >
                  <Trash2 className="h-4 w-4" />
                  Terminate Access
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
