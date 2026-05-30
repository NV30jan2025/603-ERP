"use client";

import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Clock, MapPin, User, ShieldCheck, Activity } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MoreVertical, Pencil, History, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { updateAttendanceStatus, approveAttendanceLog, rejectAttendanceLog } from "@/app/actions/attendance";
import { toast } from "sonner";
import { PermissionGate } from "@/components/shared/permission-gate";
import { Check, X, ShieldAlert } from "lucide-react";

export function AttendanceActions({ row, onUpdate }: { row: any; onUpdate: () => void }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(row.status);
  const [notes, setNotes] = useState(row.notes || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleUpdate = async () => {
    setIsSubmitting(true);
    try {
      await updateAttendanceStatus(row.id, status, notes);
      toast.success("Telemetry record synchronized successfully");
      setOpen(false);
      onUpdate();
    } catch (error) {
      toast.error("SYSTEM ERROR: Failed to update protocol");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickAction = async (action: "approve" | "reject") => {
    setIsSubmitting(true);
    try {
      if (action === "approve") {
        await approveAttendanceLog(row.id);
        toast.success("Log verified and protocol synchronized");
      } else {
        const reason = window.prompt("Reason for rejection:");
        if (reason === null) return; // Cancelled
        await rejectAttendanceLog(row.id, reason || "Rejected by administrator");
        toast.success("Log invalidated and protocol purged");
      }
      onUpdate();
    } catch (error: any) {
      toast.error(error.message || "Action failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-end gap-2 px-2">
      {row.status === "pending" && (
        <PermissionGate permission="attendance:approve">
          <div className="flex items-center gap-1.5 animate-in fade-in zoom-in duration-300">
            <Button
              variant="outline"
              size="icon"
              disabled={isSubmitting}
              onClick={() => handleQuickAction("approve")}
              className="h-8 w-8 rounded-xl border-emerald-500/30 hover:border-emerald-500/60 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-500 hover:text-emerald-400 cursor-pointer transition-all shadow-[0_0_10px_rgba(16,185,129,0.05)]"
              title="Quick Approve"
            >
              <Check className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              disabled={isSubmitting}
              onClick={() => handleQuickAction("reject")}
              className="h-8 w-8 rounded-xl border-rose-500/30 hover:border-rose-500/60 bg-rose-500/5 hover:bg-rose-500/10 text-rose-500 hover:text-rose-400 cursor-pointer transition-all shadow-[0_0_10px_rgba(244,63,94,0.05)]"
              title="Quick Reject"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </PermissionGate>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl hover:bg-white/5 cursor-pointer transition-all border border-transparent hover:border-white/10 text-muted-foreground hover:text-white">
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[200px] glass-card premium-border p-2 bg-[#030712]/95 backdrop-blur-xl">
            <div className="px-2 py-2 mb-1">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">Protocol Ops</p>
              <p className="text-[9px] text-muted-foreground font-medium">Manage {row?.users?.full_name || "Unknown User"}&apos;s logs</p>
            </div>
            <DropdownMenuSeparator className="bg-white/5" />
            <PermissionGate permission="attendance:approve">
              {row.status === "pending" && (
                <>
                  <DropdownMenuItem 
                    onClick={() => handleQuickAction("approve")}
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-xl font-bold text-[11px] gap-3 py-2.5 uppercase tracking-wider hover:bg-emerald-500/10 hover:text-emerald-500 transition-colors"
                  >
                    <Check className="h-4 w-4" />
                    Approve Log
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => handleQuickAction("reject")}
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-xl font-bold text-[11px] gap-3 py-2.5 uppercase tracking-wider hover:bg-red-500/10 hover:text-red-500 transition-colors"
                  >
                    <X className="h-4 w-4" />
                    Reject Log
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/5" />
                </>
              )}
            </PermissionGate>
            <PermissionGate permission="attendance:update" minRole="community_manager">
              <DialogTrigger asChild>
                <DropdownMenuItem className="cursor-pointer rounded-xl font-bold text-[11px] gap-3 py-2.5 uppercase tracking-wider hover:bg-primary/10 hover:text-primary transition-colors">
                  <Pencil className="h-4 w-4" />
                  Manual Edit
                </DropdownMenuItem>
              </DialogTrigger>
            </PermissionGate>
            <DropdownMenuItem className="cursor-pointer rounded-xl font-bold text-[11px] gap-3 py-2.5 uppercase tracking-wider hover:bg-white/5 transition-colors">
              <History className="h-4 w-4 text-indigo-400" />
              View History
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DialogContent className="glass-card premium-border sm:max-w-[425px] bg-[#030712]/95 backdrop-blur-2xl border-white/10">
          <DialogHeader className="space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 mb-2">
              <Activity className="h-6 w-6 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-2xl font-black uppercase tracking-tight text-white">Manual Override</DialogTitle>
              <DialogDescription className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest mt-1">
                Updating secure telemetry for {row?.users?.full_name || "Personnel"}
              </DialogDescription>
            </div>
          </DialogHeader>
          
          <div className="space-y-6 py-6">
            <div className="space-y-3">
              <Label className="text-[10px] font-black uppercase tracking-widest text-primary/70 ml-1">Status Protocol</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-12 border-input/60 bg-secondary/30 dark:border-white/10 dark:bg-white/5 rounded-xl font-bold uppercase tracking-wider text-xs focus:ring-primary/20">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent className="glass-card border border-border/50 bg-popover text-popover-foreground dark:border-white/10 dark:bg-[#030712]/95">
                  <SelectItem value="present" className="font-bold uppercase tracking-wider text-[10px] focus:bg-emerald-500/10 focus:text-emerald-500">Present</SelectItem>
                  <SelectItem value="late" className="font-bold uppercase tracking-wider text-[10px] focus:bg-orange-500/10 focus:text-orange-500">Late</SelectItem>
                  <SelectItem value="half_day" className="font-bold uppercase tracking-wider text-[10px] focus:bg-amber-500/10 focus:text-amber-500">Half Day</SelectItem>
                  <SelectItem value="absent" className="font-bold uppercase tracking-wider text-[10px] focus:bg-red-500/10 focus:text-red-500">Absent</SelectItem>
                  <SelectItem value="leave" className="font-bold uppercase tracking-wider text-[10px] focus:bg-blue-500/10 focus:text-blue-500">On Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-3">
              <Label className="text-[10px] font-black uppercase tracking-widest text-primary/70 ml-1 text-xs">Reasoning / Intelligence</Label>
              <Textarea 
                value={notes} 
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Provide justification for manual override..."
                className="min-h-[120px] bg-white/5 border-white/10 rounded-xl font-medium text-xs focus:ring-primary/20 resize-none p-4"
              />
            </div>
          </div>

          <DialogFooter className="sm:justify-start gap-3">
            <Button 
              onClick={handleUpdate} 
              disabled={isSubmitting} 
              className="w-full primary-gradient h-12 rounded-xl font-black uppercase tracking-widest text-xs shadow-xl shadow-primary/20 border-t border-white/20 active:scale-[0.98] transition-all"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Synchronizing...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Override
                </div>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const Loader2 = ({ className }: { className?: string }) => (
  <svg
    className={cn("animate-spin", className)}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    ></circle>
    <path
      className="opacity-75"
      fill="currentColor"
      d="4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    ></path>
  </svg>
);

export const getColumns = (onUpdate: () => void): ColumnDef<any>[] => [

  {
    accessorKey: "date",
    header: () => (
      <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 px-2">
        Timeline
      </div>
    ),
    cell: ({ row }) => {
      try {
        const dateVal = row.getValue("date");
        if (!dateVal) return <span className="text-muted-foreground/30 px-2">--</span>;
        const date = new Date(dateVal as string);
        if (isNaN(date.getTime())) throw new Error("Invalid date");
        return (
          <div className="flex flex-col px-2">
            <span className="text-sm font-bold tracking-tight">
              {format(date, "MMM dd, yyyy")}
            </span>
            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-tighter">
              {format(date, "EEEE")}
            </span>
          </div>
        );
      } catch (e) {
        return <span className="text-rose-500/50 px-2 font-mono text-[10px]">ERR</span>;
      }
    },
  },
  {
    id: "users_full_name",
    accessorKey: "users.full_name",
    header: () => (
      <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
        Identity
      </div>
    ),
    cell: ({ row }) => {
      const user = row.original.users;
      const role = user?.role || "Employee";
      return (
        <div className="flex items-center gap-3 py-1">
          <div className="relative">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary font-black shadow-inner">
              {user?.full_name?.[0] || <User className="h-5 w-5" />}
            </div>
            <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-lg bg-background border border-white/10 flex items-center justify-center shadow-lg">
              <ShieldCheck className="h-2.5 w-2.5 text-primary" />
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-black tracking-tight text-foreground/90 leading-none mb-1">
              {user?.full_name}
            </span>
            <Badge variant="outline" className="w-fit text-[9px] h-4 px-1.5 font-bold uppercase tracking-widest bg-primary/5 text-primary/70 border-primary/10">
              {role.replace("_", " ")}
            </Badge>
          </div>
        </div>
      );
    },
  },
  {
    id: "locations_name",
    accessorKey: "locations.name",
    header: () => (
      <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
        Deployed At
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 rounded-lg bg-slate-500/10 flex items-center justify-center border border-slate-500/10">
          <MapPin className="h-4 w-4 text-slate-500" />
        </div>
        <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">
          {row.original.locations?.name || "Remote"}
        </span>
      </div>
    ),
  },
  {
    id: "check_in",
    header: () => (
      <div className="flex items-center gap-2 px-2">
        <Clock className="h-3.5 w-3.5 text-primary" />
        <span>Check In</span>
      </div>
    ),
    cell: ({ row }) => {
      const time = row.original.check_in;
      if (!time) return <span className="text-muted-foreground/40 font-mono text-[10px]">--:--</span>;
      try {
        const dateObj = new Date(time);
        if (isNaN(dateObj.getTime())) throw new Error("Invalid date");
        return (
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" />
            <span className="text-xs font-black font-mono tracking-tighter">
              {format(dateObj, "hh:mm:ss a")}
            </span>
          </div>
        );
      } catch (e) {
        return <span className="text-rose-500/50 font-mono text-[10px]">DATA_ERR</span>;
      }
    },
  },
  {
    accessorKey: "check_out",
    header: () => (
      <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
        Exit
      </div>
    ),
    cell: ({ row }) => {
      const time = row.original.check_out;
      if (!time) return <span className="text-muted-foreground/40 font-mono text-[10px]">--:--</span>;
      try {
        const dateObj = new Date(time);
        if (isNaN(dateObj.getTime())) throw new Error("Invalid date");
        return (
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
            <span className="text-xs font-black font-mono tracking-tighter">
              {format(dateObj, "hh:mm:ss a")}
            </span>
          </div>
        );
      } catch (e) {
        return <span className="text-rose-500/50 font-mono text-[10px]">DATA_ERR</span>;
      }
    },
  },
  {
    accessorKey: "status",
    header: () => (
      <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
        Protocol
      </div>
    ),
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      const variants: Record<string, { bg: string; text: string; border: string; glow: string }> = {
        present: {
          bg: "bg-emerald-500/10",
          text: "text-emerald-500",
          border: "border-emerald-500/20",
          glow: "shadow-[0_0_15px_rgba(16,185,129,0.2)]",
        },
        absent: {
          bg: "bg-red-500/10",
          text: "text-red-500",
          border: "border-red-500/20",
          glow: "shadow-[0_0_15px_rgba(239,68,68,0.2)]",
        },
        half_day: {
          bg: "bg-amber-500/10",
          text: "text-amber-500",
          border: "border-amber-500/20",
          glow: "shadow-[0_0_15px_rgba(245,158,11,0.2)]",
        },
        late: {
          bg: "bg-orange-500/10",
          text: "text-orange-500",
          border: "border-orange-500/20",
          glow: "shadow-[0_0_15px_rgba(249,115,22,0.2)]",
        },
        leave: {
          bg: "bg-blue-500/10",
          text: "text-blue-500",
          border: "border-blue-500/20",
          glow: "shadow-[0_0_15px_rgba(59,130,246,0.2)]",
        },
      };

      const style = variants[status] || variants.present;

      return (
        <Badge
          variant="outline"
          className={cn(
            "capitalize font-black rounded-lg px-2.5 py-1 text-[10px] tracking-widest border transition-all duration-500",
            style.bg,
            style.text,
            style.border,
            style.glow
          )}
        >
          {status.replace("_", " ")}
        </Badge>
      );
    },
  },
  {
    id: "geolocation",
    header: () => (
      <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
        GPS Verification
      </div>
    ),
    cell: ({ row }) => {
      const lat = row.original.check_in_latitude;
      const lng = row.original.check_in_longitude;
      if (!lat || !lng) return <span className="text-[10px] text-muted-foreground/30 italic">No GPS Data</span>;
      
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1.5 cursor-help group">
                <div className="h-6 w-6 rounded-md bg-slate-500/5 flex items-center justify-center border border-white/5 group-hover:bg-primary/10 transition-colors">
                  <Activity className="h-3 w-3 text-muted-foreground group-hover:text-primary" />
                </div>
                <span className="text-[10px] font-mono font-bold text-muted-foreground group-hover:text-foreground transition-colors">
                  {Number(lat).toFixed(4)}, {Number(lng).toFixed(4)}
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent className="glass border-white/10 p-2">
              <p className="text-[10px] font-bold uppercase tracking-wider">Secure Geolocation Capture</p>
              <p className="text-[9px] text-muted-foreground">Verification completed via hardware-level GPS sensor.</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    },
  },
  {
    accessorKey: "notes",
    header: () => (
      <div className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
        Intelligence
      </div>
    ),
    cell: ({ row }) => {
      const notes = row.getValue("notes") as string;
      if (!notes) return <span className="text-muted-foreground/20 italic text-[10px]">No supplemental notes</span>;
      return (
        <div className="max-w-[150px] truncate">
          <span className="text-[10px] font-medium text-muted-foreground italic leading-tight">
            &quot;{notes}&quot;
          </span>
        </div>
      );
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <AttendanceActions row={row.original} onUpdate={onUpdate} />,
  },
];
