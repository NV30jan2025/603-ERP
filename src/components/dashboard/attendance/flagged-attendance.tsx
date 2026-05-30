"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  User, 
  MessageSquare, 
  ShieldAlert,
  ArrowRight,
  Filter,
  Calendar,
  MoreHorizontal,
  Square,
  CheckSquare,
  Trash2,
  ListChecks
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { 
  getFlaggedAttendance, 
  resolveAttendanceFlag, 
  resolveAttendanceFlagsBulk 
} from "@/app/actions/attendance";
import { EmptyState } from "@/components/shared/empty-state";

interface FlaggedAttendanceProps {
  onResolve?: () => void;
}

export function FlaggedAttendance({ onResolve }: FlaggedAttendanceProps) {
  const [flags, setFlags] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFlag, setSelectedFlag] = useState<any>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isResolveDialogOpen, setIsResolveDialogOpen] = useState(false);
  const [resolutionMode, setResolutionMode] = useState<"single" | "bulk">("single");
  const [resolutionNote, setResolutionNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadFlags = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getFlaggedAttendance();
      setFlags(data);
    } catch (error: any) {
      toast.error(error.message || "Failed to load flagged events");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFlags();
  }, [loadFlags]);

  const handleResolve = async (resolution: "resolved" | "dismissed") => {
    setIsSubmitting(true);
    try {
      if (resolutionMode === "bulk") {
        await resolveAttendanceFlagsBulk(selectedIds, resolution, resolutionNote);
        toast.success(`${selectedIds.length} flags ${resolution === "resolved" ? "resolved" : "dismissed"} successfully`);
        setSelectedIds([]);
      } else if (selectedFlag) {
        await resolveAttendanceFlag(selectedFlag.id, resolution, resolutionNote);
        toast.success(`Flag ${resolution === "resolved" ? "resolved" : "dismissed"} successfully`);
      }
      
      setIsResolveDialogOpen(false);
      setResolutionNote("");
      setSelectedFlag(null);
      loadFlags();
      if (onResolve) onResolve();
    } catch (error: any) {
      toast.error(error.message || "Action failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedIds.length === flags.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(flags.map(f => f.id));
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical": return "text-red-500 bg-red-500/10 border-red-500/20";
      case "high": return "text-orange-500 bg-orange-500/10 border-orange-500/20";
      case "medium": return "text-amber-500 bg-amber-500/10 border-amber-500/20";
      default: return "text-blue-500 bg-blue-500/10 border-blue-500/20";
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 w-full glass animate-pulse rounded-3xl border border-white/5" />
        ))}
      </div>
    );
  }

  if (flags.length === 0) {
    return (
      <Card className="glass-card premium-border overflow-hidden min-h-[400px] flex items-center justify-center">
        <EmptyState
          icon={CheckCircle2}
          title="All Clear"
          description="No pending attendance flags require resolution at this time."
        />
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
            <ShieldAlert className="h-5 w-5 text-orange-500" />
          </div>
          <div>
            <h3 className="text-lg font-black uppercase tracking-tight">Active Discrepancies</h3>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">Action required for punctuality governance</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={selectAll}
            className="h-9 rounded-xl border-white/10 glass hover:bg-white/5 font-black text-[10px] uppercase tracking-widest"
          >
            {selectedIds.length === flags.length ? <CheckSquare className="h-3.5 w-3.5 mr-2" /> : <Square className="h-3.5 w-3.5 mr-2" />}
            {selectedIds.length === flags.length ? "Deselect All" : "Select All"}
          </Button>
          <Badge variant="outline" className="bg-orange-500/5 text-orange-500 border-orange-500/20 px-3 py-1 rounded-full font-black text-[10px] uppercase tracking-widest">
            {flags.length} Flags Pending
          </Badge>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between p-4 bg-primary/10 border border-primary/20 rounded-3xl animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-4 px-2">
            <div className="h-10 w-10 rounded-2xl bg-primary/20 flex items-center justify-center border border-primary/30">
              <ListChecks className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-black tracking-tight">{selectedIds.length} Operations Selected</p>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Bulk governance action authorized</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="h-10 rounded-xl px-6 primary-gradient font-black text-[10px] uppercase tracking-widest shadow-lg shadow-primary/20"
              onClick={() => {
                setResolutionMode("bulk");
                setIsResolveDialogOpen(true);
              }}
            >
              Bulk Resolve
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-10 rounded-xl px-6 border-white/10 hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/20 font-black text-[10px] uppercase tracking-widest"
              onClick={() => {
                setResolutionMode("bulk");
                setIsResolveDialogOpen(true);
              }}
            >
              Bulk Dismiss
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {flags.map((flag) => (
          <div
            key={flag.id}
            className={cn(
              "group relative glass-card p-6 border transition-all duration-500 card-hover overflow-hidden flex flex-col md:flex-row md:items-center gap-6",
              selectedIds.includes(flag.id) ? "border-primary/50 bg-primary/5" : "border-white/5"
            )}
          >
            {/* Selection Checkbox */}
            <div className="absolute left-0 top-0 bottom-0 w-1 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              {/* Optional: Add a left accent bar */}
            </div>

            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "h-8 w-8 rounded-lg transition-colors",
                  selectedIds.includes(flag.id) ? "text-primary bg-primary/10" : "text-muted-foreground hover:bg-white/10"
                )}
                onClick={() => toggleSelect(flag.id)}
              >
                {selectedIds.includes(flag.id) ? (
                  <CheckSquare className="h-5 w-5" />
                ) : (
                  <Square className="h-5 w-5" />
                )}
              </Button>
            </div>
            <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 rounded-lg hover:bg-white/10"
                onClick={() => {
                  setSelectedFlag(flag);
                  setResolutionMode("single");
                  setIsResolveDialogOpen(true);
                }}
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex flex-col md:flex-row md:items-center gap-6 flex-1">
              {/* User Info */}
              <div className="flex items-center gap-4 min-w-[240px]">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-primary font-black shadow-inner">
                  {flag.user?.full_name?.[0] || "?"}
                </div>
                <div>
                  <p className="text-sm font-black tracking-tight">{flag.user?.full_name}</p>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">{flag.user?.role?.replace("_", " ")}</p>
                </div>
              </div>

              {/* Event Details */}
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-xl bg-white/5 flex items-center justify-center">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Incident Date</p>
                    <p className="text-xs font-bold">
                      {(() => {
                        try {
                          const d = new Date(flag.log?.date);
                          return isNaN(d.getTime()) ? "INVALID" : format(d, "MMM dd, yyyy");
                        } catch (e) { return "ERROR"; }
                      })()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-xl bg-white/5 flex items-center justify-center">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Check-In Time</p>
                    <p className="text-xs font-bold text-orange-500">
                      {(() => {
                        if (!flag.log?.check_in) return "MISSED";
                        try {
                          const d = new Date(flag.log.check_in);
                          return isNaN(d.getTime()) ? "INVALID" : format(d, "hh:mm a");
                        } catch (e) { return "ERROR"; }
                      })()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className={cn("h-8 w-8 rounded-xl flex items-center justify-center", getSeverityColor(flag.severity))}>
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Protocol Breach</p>
                    <p className="text-xs font-bold capitalize">{flag.flag_type?.replace("_", " ")}</p>
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 rounded-xl px-4 font-black text-[10px] uppercase tracking-widest border-white/10 hover:bg-emerald-500/10 hover:text-emerald-500 hover:border-emerald-500/20"
                  onClick={() => {
                    setSelectedFlag(flag);
                    setResolutionMode("single");
                    setIsResolveDialogOpen(true);
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 mr-2" />
                  Resolve
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10 rounded-xl px-4 font-black text-[10px] uppercase tracking-widest text-muted-foreground hover:bg-red-500/10 hover:text-red-500"
                  onClick={() => {
                    setSelectedFlag(flag);
                    setResolutionMode("single");
                    setIsResolveDialogOpen(true);
                  }}
                >
                  <XCircle className="h-3.5 w-3.5 mr-2" />
                  Dismiss
                </Button>
              </div>
            </div>

            {flag.description && (
              <div className="mt-4 p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex gap-3">
                <MessageSquare className="h-4 w-4 text-primary/40 shrink-0 mt-0.5" />
                <p className="text-xs font-medium text-muted-foreground/80 leading-relaxed italic whitespace-pre-wrap">
                  {"\""}{flag.description}{"\""}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Resolution Dialog */}
      <Dialog open={isResolveDialogOpen} onOpenChange={setIsResolveDialogOpen}>
        <DialogContent className="sm:max-w-md glass-card border-white/20 shadow-2xl backdrop-blur-xl">
          <DialogHeader className="space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
              <ShieldAlert className="h-6 w-6 text-primary" />
            </div>
            <DialogTitle className="text-2xl font-black tracking-tight">
              {resolutionMode === "bulk" ? "Bulk Resolution Protocol" : "Resolution Protocol"}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground/70 font-medium">
              {resolutionMode === "bulk" 
                ? `Authorizing resolution for ${selectedIds.length} flagged events. All selected records will share these governance notes.`
                : `Resolve the attendance discrepancy for ${selectedFlag?.user?.full_name}. This action will be audited.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-4">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Governance Notes</Label>
              <Textarea
                placeholder="Detail the reason for resolution or dismissal..."
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                className="bg-white/5 border-white/10 rounded-xl min-h-[120px] focus:ring-primary/20 transition-all resize-none p-4"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4">
              <Button
                variant="ghost"
                onClick={() => handleResolve("dismissed")}
                disabled={isSubmitting}
                className="h-12 rounded-xl font-bold hover:bg-red-500/10 hover:text-red-500 border border-transparent hover:border-red-500/20"
              >
                Dismiss Flag
              </Button>
              <Button
                onClick={() => handleResolve("resolved")}
                disabled={isSubmitting}
                className="h-12 rounded-xl primary-gradient font-bold shadow-lg shadow-primary/20"
              >
                {isSubmitting ? "Processing..." : "Authorize Resolution"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
