"use client";

import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { 
  Eye, 
  CheckCircle2, 
  Clock, 
  User, 
  MapPin, 
  FileText,
  AlertCircle,
  CheckCircle,
  History
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PermissionGate } from "@/components/shared/permission-gate";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export const getReportColumns = (
  onView: (report: any) => void,
  onReview: (id: string) => void
): ColumnDef<any>[] => [
  {
    accessorKey: "submitted_at",
    header: "Timestamp",
    cell: ({ row }) => {
      const date = row.getValue("submitted_at") as string;
      if (!date) return <span className="text-muted-foreground/40 font-mono text-[10px]">PND_SIGNAL</span>;
      
      return (
        <div className="flex flex-col">
          <span className="font-mono font-bold text-xs tracking-tighter">
            {format(new Date(date), "HH:mm:ss")}
          </span>
          <span className="text-[9px] font-medium text-muted-foreground/60 uppercase tracking-widest">
            {format(new Date(date), "MMM d, yyyy")}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: "users.full_name",
    id: "reporter",
    header: "Reporter",
    cell: ({ row }) => {
      const user = row.original.users;
      return (
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center overflow-hidden">
            <User className="h-4 w-4 text-primary" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight">{user?.full_name || "Unknown"}</span>
            <Badge variant="outline" className="w-fit h-4 text-[9px] uppercase font-bold tracking-tighter bg-white/5">
              {user?.role?.replace("_", " ") || "STAFF"}
            </Badge>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "locations.name",
    header: "Hub",
    cell: ({ row }) => (
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <MapPin className="h-3 w-3" />
        <span className="text-xs font-bold uppercase tracking-tight">
          {row.original.locations?.name || "Global Command"}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "report_type",
    header: "Intelligence Type",
    cell: ({ row }) => {
      const type = row.getValue("report_type") as string;
      return (
        <Badge variant="outline" className="bg-white/5 border-white/10 text-[10px] font-black uppercase tracking-widest px-2 py-0.5">
          {type.replace("_", " ")}
        </Badge>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      
      const statusConfig: Record<string, { color: string; icon: any; label: string }> = {
        submitted: { color: "text-blue-500 bg-blue-500/10 border-blue-500/20", icon: Clock, label: "Awaiting Review" },
        reviewed: { color: "text-amber-500 bg-amber-500/10 border-amber-500/20", icon: History, label: "In Review" },
        approved: { color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20", icon: CheckCircle, label: "Approved" },
        rejected: { color: "text-red-500 bg-red-500/10 border-red-500/20", icon: AlertCircle, label: "Rejected" },
      };

      const config = statusConfig[status] || statusConfig.submitted;

      return (
        <div className={cn("flex items-center gap-2 px-2.5 py-1 rounded-full border w-fit", config.color)}>
          <config.icon className="h-3 w-3" />
          <span className="text-[10px] font-black uppercase tracking-wider">{config.label}</span>
          {status === "submitted" && (
            <span className="relative flex h-1.5 w-1.5 ml-0.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-500"></span>
            </span>
          )}
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const report = row.original;
      return (
        <div className="flex items-center justify-end gap-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg hover:bg-white/10 hover:text-primary transition-colors"
                  onClick={() => onView(report)}
                >
                  <Eye className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="glass-card border-white/10 text-[10px] font-bold uppercase tracking-widest">
                Analyze Intel
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {(report.status === "submitted" || report.status === "reviewed") && (
            <PermissionGate permission="reports:update">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 rounded-lg text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400 transition-colors"
                      onClick={() => onReview(report.id)}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent className="glass-card border-white/10 text-[10px] font-bold uppercase tracking-widest">
                    Quick Verify
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </PermissionGate>
          )}
        </div>
      );
    },
  },
];
