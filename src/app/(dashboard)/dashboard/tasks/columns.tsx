"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { MoreHorizontal, Pencil, Trash2, Calendar, User, Clock, AlertTriangle, type LucideIcon } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { TaskDialog } from "./task-dialog";
import { deleteTask, approveTask, rejectTask, updateTaskStatus } from "@/app/actions/tasks";
import { toast } from "sonner";
import { PermissionGate } from "@/components/shared/permission-gate";
import { cn } from "@/lib/utils";
import { TaskDetailDrawer } from "./task-detail-drawer";
import { CheckCircle2, XCircle } from "lucide-react";

export const getColumns = (
  onRefresh: () => void,
  onEdit: (task: any) => void,
  onView: (task: any) => void
): ColumnDef<any>[] => [
  {
    accessorKey: "title",
    header: "Task Detail",
    cell: ({ row }) => (
      <div className="flex flex-col gap-1 py-1">
        <span className="font-bold text-sm tracking-tight group-hover:text-primary transition-colors">
          {row.getValue("title")}
        </span>
        <span className="text-[10px] text-muted-foreground/60 font-medium line-clamp-1">
          {row.original.description || "No description provided"}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "priority",
    header: "Priority",
    cell: ({ row }) => {
      const priority = row.getValue("priority") as string;
      const configs: Record<string, { color: string, bg: string, border: string }> = {
        high: { color: "text-rose-500", bg: "bg-rose-500/10", border: "border-rose-500/20" },
        medium: { color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/20" },
        low: { color: "text-emerald-500", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
      };
      const config = configs[priority] || configs.medium;
      
      return (
        <Badge className={cn("px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest border shadow-sm", config.bg, config.color, config.border)}>
          {priority}
        </Badge>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Progress",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      const configs: Record<string, { color: string, bg: string, border: string, icon: LucideIcon }> = {
        pending: { color: "text-slate-500", bg: "bg-slate-500/10", border: "border-slate-500/20", icon: Clock },
        awaiting_approval: { color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/20", icon: Clock },
        in_progress: { color: "text-indigo-500", bg: "bg-indigo-500/10", border: "border-indigo-500/20", icon: Clock },
        reviewed: { color: "text-purple-500", bg: "bg-purple-500/10", border: "border-purple-500/20", icon: Clock },
        rejected: { color: "text-rose-500", bg: "bg-rose-500/10", border: "border-rose-500/20", icon: AlertTriangle },
        completed: { color: "text-emerald-500", bg: "bg-emerald-500/10", border: "border-emerald-500/20", icon: Clock },
        cancelled: { color: "text-rose-500", bg: "bg-rose-500/10", border: "border-rose-500/20", icon: AlertTriangle },
      };
      const config = configs[status] || configs.pending;
      const Icon = config.icon;

      return (
        <Badge variant="outline" className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest gap-2", config.bg, config.color, config.border)}>
          <div className={cn("h-1.5 w-1.5 rounded-full", status === "in_progress" ? "bg-current animate-pulse" : "bg-current")} />
          {status.replace("_", " ")}
        </Badge>
      );
    },
  },
  {
    accessorKey: "assigned_to_user.full_name",
    header: "Assignee",
    cell: ({ row }) => {
      const assignee = row.original.assigned_to_user?.full_name;
      if (!assignee) return <span className="text-muted-foreground/40 text-[10px] font-black uppercase italic">Unassigned</span>;
      
      return (
        <div className="flex items-center gap-2.5 py-1">
          <div className="h-8 w-8 rounded-xl bg-primary/5 border border-primary/10 flex items-center justify-center text-primary font-black text-[10px] shadow-sm">
            {assignee.split(" ").map((n: string) => n[0]).join("").toUpperCase()}
          </div>
          <span className="text-xs font-bold tracking-tight">{assignee}</span>
        </div>
      );
    },
  },
  {
    accessorKey: "due_date",
    header: "Deadline",
    cell: ({ row }) => {
      const dateStr = row.getValue("due_date") as string;
      if (!dateStr) return <span className="text-muted-foreground/40 text-[10px] uppercase font-black">Open Ended</span>;
      
      const date = new Date(dateStr);
      const isOverdue = date < new Date() && row.original.status !== "completed";
      
      return (
        <div className={cn("flex flex-col gap-0.5", isOverdue ? "text-rose-500" : "text-foreground")}>
          <div className="flex items-center gap-1.5 font-bold text-xs">
            <Calendar className="h-3 w-3" />
            {format(date, "MMM d")}
          </div>
          <span className="text-[10px] font-medium uppercase tracking-tighter opacity-60">
            {isOverdue ? "Overdue" : "Target Date"}
          </span>
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const task = row.original;

      const handleDelete = async () => {
        if (!confirm("Are you sure you want to delete this task?")) return;
        try {
          await deleteTask(task.id);
          toast.success("Task purged successfully");
          onRefresh();
        } catch (error) {
          toast.error("Failed to delete task");
        }
      };

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 w-10 p-0 cursor-pointer rounded-xl hover:bg-primary/5 text-muted-foreground hover:text-primary transition-all">
              <span className="sr-only">Open task menu</span>
              <MoreHorizontal className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[200px] glass-card premium-border p-2">
            <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-2 py-1.5">
              Task Controls
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-white/5" />
            <DropdownMenuItem 
              onClick={() => onView(task)} 
              className="cursor-pointer rounded-lg font-bold text-xs gap-2 py-2"
            >
              <User className="h-4 w-4 text-primary" />
              View Details
            </DropdownMenuItem>
            
            <DropdownMenuSeparator className="bg-white/5" />

            {task.status === "completed" && (
              <PermissionGate permission="tasks:approve">
                <DropdownMenuItem 
                  onClick={async (e) => {
                    e.stopPropagation();
                    try {
                      await updateTaskStatus(task.id, "reviewed");
                      toast.success("Work verified and approved");
                      onRefresh();
                    } catch (error: any) {
                      toast.error("Verification failed");
                    }
                  }} 
                  className="cursor-pointer rounded-lg font-bold text-xs gap-2 py-2 text-emerald-500 focus:text-emerald-600 focus:bg-emerald-500/5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Verify Work Done
                </DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/5" />
              </PermissionGate>
            )}

            <DropdownMenuItem 
              onClick={() => onEdit(task)} 
              className="cursor-pointer rounded-lg font-bold text-xs gap-2 py-2"
            >
              <Pencil className="h-4 w-4 text-primary" />
              Edit Task
            </DropdownMenuItem>

            <PermissionGate permission="tasks:delete">
              <DropdownMenuSeparator className="bg-white/5" />
              <DropdownMenuItem onClick={handleDelete} className="text-red-500 focus:text-red-600 cursor-pointer rounded-lg font-bold text-xs gap-2 py-2 focus:bg-red-500/5">
                <Trash2 className="h-4 w-4" />
                Purge Task
              </DropdownMenuItem>
            </PermissionGate>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];
