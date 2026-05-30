"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  User, 
  FileText,
  CreditCard,
  Calendar,
  AlertCircle,
  MoreVertical,
  ChevronRight,
  Activity,
  Zap,
  ShieldCheck,
  Search,
  Layers,
  ArrowUpRight
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getApprovalRequests, processApproval } from "@/app/actions/workflow";
import { toast } from "sonner";
import { usePermission } from "@/hooks/use-permission";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRealtime } from "@/hooks/use-realtime";

interface ApprovalsDashboardProps {
  initialRequests?: any[];
}

export function ApprovalsDashboard({ initialRequests = [] }: ApprovalsDashboardProps) {
  const [requests, setRequests] = useState(initialRequests);
  const [loading, setLoading] = useState(initialRequests.length === 0);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [action, setAction] = useState<"approve" | "reject">("approve");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadHistory = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      const data = await getApprovalRequests();
      setRequests(data || []);
    } catch (error) {
      toast.error("Failed to load approval history");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialRequests.length === 0) {
      loadHistory();
    }
  }, [initialRequests, loadHistory]);

  // Real-time synchronization
  useRealtime({
    table: "workflow_requests",
    onData: () => loadHistory(true),
  });

  async function handleAction() {
    if (!selectedRequest) return;
    
    try {
      setIsSubmitting(true);
      await processApproval(selectedRequest.id, action, comment);
      toast.success(`Request ${action === "approve" ? "approved" : "rejected"} successfully`);
      setIsReviewOpen(false);
      setComment("");
      await loadHistory(true);
    } catch (error: any) {
      toast.error(error.message || "Operation failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  const getRequestIcon = (type: string) => {
    switch (type) {
      case "payment_verification": return <CreditCard className="size-4" />;
      case "leave_approval": return <Calendar className="size-4" />;
      case "attendance_correction": return <Clock className="size-4" />;
      case "manual_attendance": return <Activity className="size-4" />;
      case "task_completion": return <CheckCircle2 className="size-4" />;
      default: return <AlertCircle className="size-4" />;
    }
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "type",
      header: ({ column }) => (
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Entity Module</span>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-4">
          <div className="size-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-primary shadow-inner">
            {getRequestIcon(row.original.workflow_type)}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-black uppercase tracking-tight text-white/90">{row.original.workflow_type?.replace("_", " ")}</span>
            <span className="text-[10px] font-bold text-muted-foreground/40 uppercase tracking-widest">Protocol ID: #{row.original.id.slice(0, 8)}</span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "requested_by",
      id: "requester",
      header: ({ column }) => (
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Lead Operator</span>
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-[10px] font-black text-primary">
            {row.original.user?.full_name?.charAt(0)}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-black text-white/80">{row.original.user?.full_name}</span>
            <span className="text-[10px] font-bold text-muted-foreground/40 uppercase tracking-widest">{format(new Date(row.original.created_at), "MMM d, HH:mm")}</span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "priority",
      header: ({ column }) => (
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Severity</span>
      ),
      cell: ({ row }) => {
        const priority = row.original.priority || "medium";
        return (
          <Badge variant="outline" className={cn(
            "capitalize text-[9px] h-5 font-black tracking-widest border-none px-3",
            priority === 'high' ? 'bg-rose-500/10 text-rose-500' : 
            priority === 'medium' ? 'bg-amber-500/10 text-amber-500' : 
            'bg-blue-500/10 text-blue-500'
          )}>
            {priority}
          </Badge>
        );
      },
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Decision State</span>
      ),
      cell: ({ row }) => <StatusBadge status={row.original.status} className="h-6 px-4 rounded-full font-black text-[9px] uppercase tracking-widest border-none" />,
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const request = row.original;
        const isPending = request.status === "pending";

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-10 w-10 p-0 rounded-xl hover:bg-white/5 border border-transparent hover:border-white/10 transition-all">
                  <MoreVertical className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-[#030712]/90 backdrop-blur-2xl border-white/10 p-2 min-w-[180px]">
                <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 px-2 py-1.5">Workved Portal</DropdownMenuLabel>
                <DropdownMenuItem className="text-xs font-bold text-white/80 focus:bg-white/5 rounded-lg px-2 py-2 cursor-pointer" onClick={() => {
                  setSelectedRequest(request);
                  // Open details
                }}>
                  <Layers className="mr-2 h-4 w-4 text-primary" /> System Trace
                </DropdownMenuItem>
                {isPending && (
                  <>
                    <DropdownMenuSeparator className="bg-white/5" />
                    <DropdownMenuItem className="text-xs font-bold text-emerald-500 focus:bg-emerald-500/10 focus:text-emerald-500 rounded-lg px-2 py-2 cursor-pointer" onClick={() => {
                      setSelectedRequest(request);
                      setAction("approve");
                      setIsReviewOpen(true);
                    }}>
                      <CheckCircle2 className="mr-2 h-4 w-4" /> Authorize
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-xs font-bold text-rose-500 focus:bg-rose-500/10 focus:text-rose-500 rounded-lg px-2 py-2 cursor-pointer" onClick={() => {
                      setSelectedRequest(request);
                      setAction("reject");
                      setIsReviewOpen(true);
                    }}>
                      <XCircle className="mr-2 h-4 w-4" /> Terminate
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-3 space-y-8">
           {/* Intelligence Stats Grid */}
           <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="glass-card premium-border p-6 space-y-4 bg-white/[0.02]">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
                    <Clock className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground/40" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-1">Queue Load</p>
                  <p className="text-3xl font-black tracking-tighter text-white">{requests.filter(r => r.status === 'pending').length}</p>
                </div>
              </div>

              <div className="glass-card premium-border p-6 space-y-4 bg-white/[0.02]">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                    <Zap className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground/40" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-1">Authorization SLA</p>
                  <p className="text-3xl font-black tracking-tighter text-white">98.4%</p>
                </div>
              </div>

              <div className="glass-card premium-border p-6 space-y-4 bg-white/[0.02]">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground/40" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 mb-1">System Integrity</p>
                  <p className="text-3xl font-black tracking-tighter text-white">Lvl Max</p>
                </div>
              </div>
           </div>

          <div className="glass-card premium-border bg-black/20 p-6">
            <DataTable 
              columns={columns} 
              data={requests} 
              searchKey="requester" 
              searchPlaceholder="Search by requester..."
            />
          </div>
        </div>
        
        <div className="space-y-6">
          <div className="glass-card premium-border p-6 bg-white/[0.02]">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary mb-6 flex items-center gap-3">
              <Activity className="size-4" /> Live Signal Feed
            </h3>
            <div className="space-y-6">
              {requests.slice(0, 6).map((req, i) => (
                <div key={i} className="flex gap-4 group cursor-pointer">
                  <div className="size-1.5 mt-2 rounded-full bg-primary/40 group-hover:bg-primary transition-all duration-500 group-hover:scale-150 group-hover:shadow-[0_0_8px_rgba(var(--primary),0.8)]" />
                  <div className="flex-1 space-y-1 overflow-hidden">
                    <p className="text-[11px] font-black text-white/90 truncate uppercase tracking-tight group-hover:text-primary transition-colors">
                      {req.user?.full_name} initiated {req.workflow_type?.replace("_", " ")}
                    </p>
                    <p className="text-[9px] font-bold text-muted-foreground/40 uppercase tracking-widest">{format(new Date(req.created_at), "HH:mm:ss")} • SYNC ACTIVE</p>
                  </div>
                  <ChevronRight className="size-3 mt-1.5 text-muted-foreground/20 group-hover:text-primary/40 group-hover:translate-x-1 transition-all" />
                </div>
              ))}
            </div>
            <Button variant="link" className="w-full mt-8 text-[10px] font-black uppercase tracking-[0.2em] text-primary/60 hover:text-primary h-auto py-0">View Manifest Archive</Button>
          </div>

          <div className="glass-card premium-border p-8 bg-primary/5 border-primary/20 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4">
              <Zap className="h-10 w-10 text-primary/10 group-hover:text-primary/20 transition-colors duration-700" />
            </div>
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-white mb-2">Operational Relay</h3>
            <p className="text-xs font-medium text-muted-foreground/60 mb-6 leading-relaxed">Neural workflow relay is functioning within optimal parameters.</p>
            <div className="h-1 bg-white/5 rounded-full overflow-hidden mb-2">
              <div className="h-full bg-primary w-[98%] shadow-[0_0_10px_rgba(var(--primary),0.5)]" />
            </div>
            <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest text-primary/60">
              <span>Relay Accuracy</span>
              <span>98.4%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Review Dialog */}
      <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
        <DialogContent className="sm:max-w-[425px] bg-[#030712]/95 backdrop-blur-3xl border-white/10 p-0 overflow-hidden rounded-[2.5rem]">
          <DialogHeader className="p-8 pb-0">
            <DialogTitle className="flex items-center gap-3 text-2xl font-black tracking-tighter text-white">
              <div className={cn(
                "size-10 rounded-2xl flex items-center justify-center border",
                action === "approve" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" : "bg-rose-500/10 border-rose-500/20 text-rose-500"
              )}>
                {action === "approve" ? <CheckCircle2 className="size-6" /> : <XCircle className="size-6" />}
              </div>
              {action === "approve" ? "Authorization Grant" : "Access Termination"}
            </DialogTitle>
            <DialogDescription className="text-xs font-medium text-muted-foreground/60 mt-2 uppercase tracking-wide">
              Proceeding with final protocol validation for {selectedRequest?.workflow_type?.replace("_", " ")}.
            </DialogDescription>
          </DialogHeader>
          <div className="p-8 space-y-8">
            <div className="rounded-[2rem] border border-white/5 bg-white/[0.02] p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Protocol Module</span>
                <span className="text-xs font-black text-white uppercase">{selectedRequest?.workflow_type?.replace("_", " ")}</span>
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-white/5">
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Lead Operator</span>
                <span className="text-xs font-black text-primary uppercase">{selectedRequest?.user?.full_name}</span>
              </div>
            </div>
            <div className="space-y-4">
              <Label htmlFor="comment" className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground ml-1">Manifest Commentary</Label>
              <Textarea 
                id="comment" 
                placeholder={action === "approve" ? "Validation successful. Authorization granted." : "Access denied due to non-compliance with protocol section..."} 
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="min-h-[120px] bg-white/5 border-white/10 rounded-[1.5rem] text-sm font-medium p-4 focus:ring-primary/20 transition-all resize-none"
              />
            </div>
          </div>
          <DialogFooter className="p-8 bg-white/5 border-t border-white/5">
            <Button variant="ghost" onClick={() => setIsReviewOpen(false)} className="text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-white hover:bg-white/5">Cancel Protocol</Button>
            <Button 
              className={cn(
                "rounded-2xl font-black uppercase tracking-[0.2em] text-[10px] px-8 h-12 transition-all active:scale-95",
                action === "approve" ? "primary-gradient shadow-2xl shadow-primary/20" : "bg-rose-500 hover:bg-rose-600 text-white shadow-2xl shadow-rose-500/20"
              )}
              onClick={handleAction}
              disabled={isSubmitting}
            >
              {isSubmitting ? "PROCESSING..." : (action === "approve" ? "GRANT AUTHORIZATION" : "TERMINATE ACCESS")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
