"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle, 
  ArrowRight,
  MessageSquare,
  User,
  Calendar,
  FileText,
  Zap,
  MapPin, 
  Activity,
  Layers,
  ChevronRight
} from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Sheet, 
  SheetContent, 
  SheetDescription, 
  SheetHeader, 
  SheetTitle, 
  SheetTrigger,
  SheetFooter
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { getPendingApprovals, processApproval } from "@/app/actions/workflow";
import { getLeaveById } from "@/app/actions/hr";
import { getAttendanceById } from "@/app/actions/attendance";
import { StatusBadge } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils";
import { useRealtime } from "@/hooks/use-realtime";

export function ApprovalInbox() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [leaveDetails, setLeaveDetails] = useState<any>(null);
  const [attendanceDetails, setAttendanceDetails] = useState<any>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const loadRequests = useCallback(async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    try {
      const data = await getPendingApprovals();
      setRequests(data || []);
    } catch (error: any) {
      toast.error(error.message || "Failed to load approvals");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  // Real-time synchronization
  useRealtime({
    table: "workflow_requests",
    onData: () => loadRequests(true),
  });

  useEffect(() => {
    if (selectedRequest?.workflow_type === 'leave_approval' && selectedRequest.entity_id) {
      loadLeaveDetails(selectedRequest.entity_id);
    } else if (selectedRequest?.workflow_type === 'manual_attendance' && selectedRequest.entity_id) {
      loadAttendanceDetails(selectedRequest.entity_id);
    } else {
      setLeaveDetails(null);
      setAttendanceDetails(null);
    }
  }, [selectedRequest]);

  async function loadAttendanceDetails(id: string) {
    try {
      setLoadingDetails(true);
      const details = await getAttendanceById(id);
      setAttendanceDetails(details);
    } catch (error) {
      console.error("Error loading attendance details:", error);
    } finally {
      setLoadingDetails(false);
    }
  }

  async function loadLeaveDetails(id: string) {
    try {
      setLoadingDetails(true);
      const details = await getLeaveById(id);
      setLeaveDetails(details);
    } catch (error) {
      console.error("Error loading leave details:", error);
    } finally {
      setLoadingDetails(false);
    }
  }

  async function handleAction(id: string, action: "approve" | "reject") {
    try {
      setProcessing(id);
      const result = await processApproval(id, action, comment);
      
      if (result.success) {
        toast.success(`Request ${action === "approve" ? "approved" : "rejected"} successfully`);
        setComment("");
        setSelectedRequest(null);
        await loadRequests(true);
      }
    } catch (error: any) {
      toast.error(error.message || "Action failed");
    } finally {
      setProcessing(null);
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-64 rounded-3xl bg-white/5 border border-white/10 animate-pulse" />
        ))}
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="glass-card premium-border p-20 text-center relative overflow-hidden group animate-in fade-in zoom-in-95 duration-1000">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
        <div className="relative z-10 space-y-6">
          <div className="h-20 w-20 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto shadow-2xl shadow-emerald-500/20 group-hover:rotate-12 transition-transform duration-700">
            <CheckCircle2 className="h-10 w-10 text-emerald-500" />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-black uppercase tracking-tighter text-white">Queue Cleared</h3>
            <p className="text-sm text-muted-foreground/60 max-w-md mx-auto font-medium leading-relaxed">
              No pending authorizations detected in your sector. All operational workflows are currently in sync.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
      {requests.map((request, idx) => {
        const currentStep = request.steps?.find((s: any) => s.step_number === request.current_step);
        
        return (
          <Card key={request.id} className="group glass-card premium-border overflow-hidden bg-white/[0.02] card-hover border-white/5 hover:border-primary/20 transition-all duration-500 animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: `${idx * 100}ms` }}>
            <div className="absolute top-0 left-0 w-1 h-full bg-primary/20 group-hover:bg-primary transition-all duration-700 group-hover:shadow-[0_0_15px_rgba(var(--primary),0.6)]" />
            
            <CardHeader className="pb-4 space-y-4">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="text-[9px] uppercase tracking-[0.2em] font-black bg-primary/5 text-primary border-primary/20 px-3 py-1 rounded-full">
                  {request.workflow_type.replace("_", " ")}
                </Badge>
                <div className="flex items-center gap-2 text-[10px] font-bold text-muted-foreground/60 uppercase tracking-widest">
                  <Clock className="h-3 w-3" />
                  {format(new Date(request.created_at), "MMM d, HH:mm")}
                </div>
              </div>
              <CardTitle className="text-xl font-black tracking-tight group-hover:text-primary transition-colors line-clamp-1">{request.title}</CardTitle>
            </CardHeader>

            <CardContent className="pb-6 space-y-6">
              <div className="flex items-center gap-4 p-3 rounded-2xl bg-white/5 border border-white/5 group-hover:bg-white/10 transition-colors">
                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-black text-sm border border-primary/20">
                  {request.user?.full_name?.charAt(0) || "U"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-black uppercase tracking-tight text-white/90 truncate">{request.user?.full_name}</p>
                  <p className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest truncate">{request.user?.email}</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-widest p-3 rounded-2xl border border-white/5 bg-black/20">
                <span className="text-muted-foreground/60">Matrix Position</span>
                <span className="flex items-center gap-2 text-primary">
                  {request.current_step} / {request.total_steps}
                  <ArrowRight className="h-3 w-3 animate-pulse" />
                  {currentStep?.approver_role.toUpperCase()}
                </span>
              </div>
            </CardContent>

            <CardFooter className="pt-2 px-6 pb-6 flex gap-3">
              <Sheet open={selectedRequest?.id === request.id} onOpenChange={(open) => setSelectedRequest(open ? request : null)}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="flex-1 h-12 rounded-xl text-[10px] font-black uppercase tracking-widest glass hover:bg-white/5 border-white/10 transition-all active:scale-95">
                    Analyze Details
                  </Button>
                </SheetTrigger>
                <SheetContent className="sm:max-w-2xl border-l border-white/5 bg-[#030712]/95 backdrop-blur-3xl p-0 flex flex-col scrollbar-hide">
                  <div className="flex-1 overflow-y-auto px-8 py-10 space-y-10">
                    <SheetHeader className="space-y-6 text-left">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
                          {request.workflow_type.replace("_", " ")}
                        </Badge>
                        <StatusBadge status={request.status} />
                      </div>
                      <div className="space-y-2">
                        <SheetTitle className="text-4xl font-black tracking-tighter text-white leading-[0.9]">
                          {request.title}
                        </SheetTitle>
                        <SheetDescription className="text-base font-medium text-muted-foreground/60 leading-relaxed italic">
                          Submitted by {request.user?.full_name} on {format(new Date(request.created_at), "PPPP")}
                        </SheetDescription>
                      </div>
                    </SheetHeader>

                    <div className="space-y-10">
                      {selectedRequest?.workflow_type === 'leave_approval' && (
                        <div className="space-y-6">
                          <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary flex items-center gap-3">
                            <Calendar className="h-4 w-4" /> Operational Leave Matrix
                          </h4>
                          {loadingDetails ? (
                            <div className="h-32 animate-pulse bg-white/5 rounded-3xl border border-white/5" />
                          ) : leaveDetails ? (
                            <div className="grid grid-cols-2 gap-6 p-8 rounded-[2.5rem] bg-primary/5 border border-primary/10 relative overflow-hidden group">
                              <div className="absolute -right-10 -bottom-10 opacity-5 group-hover:opacity-10 transition-opacity">
                                <Calendar className="h-40 w-40" />
                              </div>
                              <div className="space-y-1 relative z-10">
                                <p className="text-[9px] uppercase font-black tracking-widest text-muted-foreground/50">Category</p>
                                <Badge variant="secondary" className="capitalize px-4 py-1 rounded-full font-bold">{leaveDetails.leave_type}</Badge>
                              </div>
                              <div className="space-y-1 relative z-10">
                                <p className="text-[9px] uppercase font-black tracking-widest text-muted-foreground/50">Total Duration</p>
                                <p className="text-xl font-black tracking-tighter text-white">{leaveDetails.total_days} Deployment Days</p>
                              </div>
                              <div className="col-span-2 space-y-1 pt-6 border-t border-white/5 relative z-10">
                                <p className="text-[9px] uppercase font-black tracking-widest text-muted-foreground/50">Timeline Window</p>
                                <p className="text-sm font-bold text-white/80">
                                  {format(new Date(leaveDetails.start_date), "MMM d")} — {format(new Date(leaveDetails.end_date), "MMM d, yyyy")}
                                </p>
                              </div>
                              <div className="col-span-2 space-y-2 pt-6 border-t border-white/5 relative z-10">
                                <p className="text-[9px] uppercase font-black tracking-widest text-muted-foreground/50">Operational Context</p>
                                <p className="text-sm font-medium italic text-muted-foreground/90 leading-relaxed bg-black/40 p-4 rounded-2xl border border-white/5">
                                  "{leaveDetails.reason}"
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="p-8 rounded-3xl bg-rose-500/5 border border-rose-500/10 text-[10px] font-black uppercase tracking-widest text-rose-500 text-center">
                              Telemetry Synchronization Interrupted.
                            </div>
                          )}
                        </div>
                      )}

                      {selectedRequest?.workflow_type === 'manual_attendance' && (
                        <div className="space-y-6">
                          <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-500 flex items-center gap-3">
                            <Activity className="h-4 w-4" /> Attendance Telemetry
                          </h4>
                          {loadingDetails ? (
                            <div className="h-32 animate-pulse bg-white/5 rounded-3xl border border-white/5" />
                          ) : attendanceDetails ? (
                            <div className="grid grid-cols-2 gap-6 p-8 rounded-[2.5rem] bg-amber-500/5 border border-amber-500/10 relative overflow-hidden group">
                               <div className="absolute -right-10 -bottom-10 opacity-5 group-hover:opacity-10 transition-opacity">
                                <Activity className="h-40 w-40" />
                              </div>
                              <div className="space-y-1 relative z-10">
                                <p className="text-[9px] uppercase font-black tracking-widest text-muted-foreground/50">Node Type</p>
                                <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-none px-4 py-1 rounded-full font-bold">Manual Log Override</Badge>
                              </div>
                              <div className="space-y-1 relative z-10">
                                <p className="text-[9px] uppercase font-black tracking-widest text-muted-foreground/50">Station Hub</p>
                                <p className="text-sm font-black text-white/90 flex items-center gap-2">
                                  <MapPin className="h-3.5 w-3.5 text-amber-500" />
                                  {attendanceDetails.locations?.name}
                                </p>
                              </div>
                              <div className="col-span-2 grid grid-cols-2 gap-6 pt-6 border-t border-white/5 relative z-10">
                                <div className="space-y-1">
                                  <p className="text-[9px] uppercase font-black tracking-widest text-muted-foreground/50">Entry Timestamp</p>
                                  <p className="text-2xl font-black text-emerald-500 tracking-tighter">
                                    {attendanceDetails.check_in ? format(new Date(attendanceDetails.check_in), "hh:mm:ss a") : "N/A"}
                                  </p>
                                </div>
                                <div className="space-y-1">
                                  <p className="text-[9px] uppercase font-black tracking-widest text-muted-foreground/50">Exit Timestamp</p>
                                  <p className="text-2xl font-black text-orange-500 tracking-tighter">
                                    {attendanceDetails.check_out ? format(new Date(attendanceDetails.check_out), "hh:mm:ss a") : "N/A"}
                                  </p>
                                </div>
                              </div>
                              {attendanceDetails.notes && (
                                <div className="col-span-2 space-y-2 pt-6 border-t border-white/5 relative z-10">
                                  <p className="text-[9px] uppercase font-black tracking-widest text-muted-foreground/50">Override Justification</p>
                                  <p className="text-sm font-medium italic text-muted-foreground/90 leading-relaxed bg-black/40 p-4 rounded-2xl border border-white/5">
                                    "{attendanceDetails.notes}"
                                  </p>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="p-8 rounded-3xl bg-rose-500/5 border border-rose-500/10 text-[10px] font-black uppercase tracking-widest text-rose-500 text-center">
                              Critical Node Retrieval Failure.
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-4 p-6 rounded-3xl bg-white/5 border border-white/5">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground flex items-center gap-3">
                          <FileText className="h-4 w-4" /> Submission Manifest
                        </h4>
                        <p className="text-sm font-medium leading-relaxed text-white/80">{request.description}</p>
                      </div>

                      <div className="space-y-6">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">Workflow Chain Progression</h4>
                        <div className="space-y-4 relative before:absolute before:left-[19px] before:top-4 before:bottom-4 before:w-1 before:bg-white/5">
                          {request.steps.sort((a: any, b: any) => a.step_number - b.step_number).map((step: any) => (
                            <div key={step.id} className={cn(
                              "flex items-center gap-6 p-5 rounded-[2rem] border transition-all relative z-10",
                              step.step_number === request.current_step ? "bg-primary/10 border-primary/30 shadow-2xl shadow-primary/10 ring-1 ring-primary/20" : "bg-white/[0.02] border-white/5"
                            )}>
                              <div className={cn(
                                "h-10 w-10 rounded-2xl flex items-center justify-center font-black text-xs shadow-inner transition-colors",
                                step.status === "approved" ? "bg-emerald-500 text-white" :
                                step.status === "rejected" ? "bg-rose-500 text-white" :
                                step.step_number === request.current_step ? "bg-primary text-white" : "bg-white/10 text-muted-foreground"
                              )}>
                                {step.step_number}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-3 mb-0.5">
                                  <p className="text-xs font-black uppercase tracking-widest text-white/90">
                                    {step.approver_role.toUpperCase()}
                                  </p>
                                  {step.step_number === request.current_step && (
                                    <Badge variant="secondary" className="text-[8px] font-black px-2 h-4 rounded-full bg-primary/20 text-primary border-none">ACTIVE NODE</Badge>
                                  )}
                                </div>
                                <p className="text-[10px] font-bold text-muted-foreground/60 uppercase tracking-tight">
                                  {step.status === "pending" ? "Waiting for authorization..." : `Authenticated by ${step.approver_id || "System Matrix"}`}
                                </p>
                              </div>
                              <StatusBadge status={step.status} className="h-6 px-3 rounded-full font-black text-[9px] uppercase tracking-widest border-none" />
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground flex items-center gap-3">
                          <MessageSquare className="h-4 w-4 text-primary" /> Decision Log & Commentary
                        </h4>
                        <div className="relative">
                          <Textarea 
                            placeholder="Provide final authorization context or rejection rationale..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            className="min-h-[120px] bg-white/5 border-white/10 rounded-2xl text-sm font-medium placeholder:italic p-4 focus:ring-primary/20 transition-all resize-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-8 bg-white/5 border-t border-white/10 backdrop-blur-3xl grid grid-cols-2 gap-6">
                    <Button 
                      variant="outline" 
                      className="w-full h-14 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] glass hover:bg-rose-500/10 border-white/10 hover:border-rose-500/20 text-rose-500 transition-all active:scale-95"
                      onClick={() => handleAction(request.id, "reject")}
                      disabled={processing === request.id}
                    >
                      <XCircle className="mr-3 h-5 w-5" /> Deny Access
                    </Button>
                    <Button 
                      className="w-full h-14 rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] primary-gradient shadow-2xl shadow-primary/20 border-t border-white/20 transition-all active:scale-95"
                      onClick={() => handleAction(request.id, "approve")}
                      disabled={processing === request.id}
                    >
                      <CheckCircle2 className="mr-3 h-5 w-5" /> Authorize Release
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
