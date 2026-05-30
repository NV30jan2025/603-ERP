"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { 
  MessageSquare, 
  Paperclip, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  FileText,
  Image as ImageIcon,
  File,
  Send,
  Clock,
  ChevronRight
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FileUploadField } from "@/components/shared/file-upload-field";
import {
  addTaskAttachment,
  addTaskComment,
  getTaskDetail,
  approveTask,
  rejectTask,
  updateTask,
  updateTaskStatus,
} from "@/app/actions/tasks";
import { PermissionGate } from "@/components/shared/permission-gate";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/lib/supabase/client";

interface TaskDetailDrawerProps {
  taskId: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

type TaskDetailData = {
  task: Record<string, any>;
  assignments: Record<string, any>[];
  comments: Record<string, any>[];
  attachments: Record<string, any>[];
  activity: Record<string, any>[];
};

export function TaskDetailDrawer({ taskId, trigger, open: externalOpen, onOpenChange: setExternalOpen }: TaskDetailDrawerProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = setExternalOpen !== undefined ? setExternalOpen : setInternalOpen;
  const [loading, setLoading] = useState(false);
  const [comment, setComment] = useState("");
  const [detail, setDetail] = useState<TaskDetailData | null>(null);
  const task = detail?.task;

  const loadDetail = async (isBackground = false) => {
    if (!detail) setLoading(true);
    try {
      const data = await getTaskDetail(taskId);
      setDetail(data);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to load task details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadDetail();

      // Subscribe to real-time comments and activity for this task
      const channel = supabase
        .channel(`task-detail-${taskId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "task_comments",
            filter: `task_id=eq.${taskId}`,
          },
          () => {
            loadDetail();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "task_activity",
            filter: `task_id=eq.${taskId}`,
          },
          () => {
            loadDetail();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "tasks",
            filter: `id=eq.${taskId}`,
          },
          () => {
            loadDetail();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [open, taskId]);

  const handleAddComment = async () => {
    if (!comment.trim()) return;
    try {
      await addTaskComment(taskId, comment.trim());
      setComment("");
      await loadDetail();
      toast.success("Comment added");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to add comment");
    }
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType?.startsWith('image/')) return <ImageIcon className="h-4 w-4" />;
    if (mimeType?.includes('pdf') || mimeType?.includes('doc')) return <FileText className="h-4 w-4" />;
    return <File className="h-4 w-4" />;
  };

  const statusColors: Record<string, string> = {
    pending: "bg-slate-500/10 text-slate-500 border-slate-500/20",
    in_progress: "bg-indigo-500/10 text-indigo-500 border-indigo-500/20",
    completed: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    rejected: "bg-rose-500/10 text-rose-500 border-rose-500/20",
    awaiting_approval: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="sm:max-w-2xl p-0 flex flex-col glass-card border-l border-white/5">
        <div className="flex-1 overflow-y-auto px-6 py-8 space-y-8 scrollbar-hide">
          <SheetHeader className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border", statusColors[task?.status] || statusColors.pending)}>
                <div className="h-1.5 w-1.5 rounded-full bg-current mr-2 animate-pulse" />
                {String(task?.status ?? "pending").replace("_", " ")}
              </Badge>
              <Badge variant="outline" className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/10 bg-white/5">
                {String(task?.priority ?? "medium")} Priority
              </Badge>
            </div>
            <div>
              <SheetTitle className="text-3xl font-black tracking-tight text-gradient mb-2 leading-tight">
                {String(task?.title ?? "Task Detail")}
              </SheetTitle>
              <SheetDescription className="text-sm font-medium text-muted-foreground/80 leading-relaxed">
                {String(task?.description ?? "Operational task workflow detail")}
              </SheetDescription>
            </div>
          </SheetHeader>

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Activity className="h-6 w-6 text-primary animate-pulse" />
              </div>
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Synchronizing task data...</p>
            </div>
          ) : detail ? (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
              
              <div className="grid grid-cols-2 gap-4">
                <div className="glass-card p-4 flex flex-col gap-1 border border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Target Deadline</span>
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Clock className="h-4 w-4 text-primary" />
                    {task?.due_date ? format(new Date(String(task.due_date)), "MMM d, yyyy") : "No deadline"}
                  </div>
                </div>
                <div className="glass-card p-4 flex flex-col gap-1 border border-white/5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">Created Date</span>
                  <div className="flex items-center gap-2 text-sm font-bold">
                    <Activity className="h-4 w-4 text-primary" />
                    {task?.created_at ? format(new Date(String(task.created_at)), "MMM d, yyyy") : "Recent"}
                  </div>
                </div>
              </div>

              {task?.rejected_reason && task.status === "rejected" && (
                <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5 space-y-2 animate-pulse shadow-lg shadow-rose-500/5">
                  <div className="flex items-center gap-2 text-rose-500 font-black text-xs uppercase tracking-widest">
                    <AlertCircle className="h-4 w-4" />
                    Rejection Insight
                  </div>
                  <p className="text-sm font-medium text-muted-foreground italic leading-relaxed">
                    "{String(task.rejected_reason)}"
                  </p>
                </div>
              )}

              {task?.status === "awaiting_approval" && (
                <PermissionGate permission="tasks:approve">
                  <div className="flex flex-col gap-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-500 mb-1 ml-1">Initiation Protocol Required</p>
                    <div className="flex gap-3 p-1 rounded-2xl bg-amber-500/5 border border-amber-500/20">
                      <Button 
                        onClick={async () => {
                          try {
                            await approveTask(taskId);
                            toast.success("Task initiation approved");
                            await loadDetail();
                          } catch (error: any) {
                            toast.error(error.message);
                          }
                        }}
                        className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold h-11 rounded-xl shadow-lg shadow-amber-500/20 gap-2 active:scale-[0.98] transition-all"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Authorize Initiation
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={async () => {
                          const reason = prompt("Reason for rejection:");
                          if (reason === null) return;
                          try {
                            await rejectTask(taskId, reason);
                            toast.success("Task rejected");
                            await loadDetail();
                          } catch (error: any) {
                            toast.error(error.message);
                          }
                        }}
                        className="flex-1 font-bold h-11 rounded-xl glass hover:bg-rose-500/10 border-white/10 hover:border-rose-500/20 text-rose-500 gap-2 transition-all"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </Button>
                    </div>
                  </div>
                </PermissionGate>
              )}

              {task?.status === "completed" && (
                <PermissionGate permission="tasks:approve">
                  <div className="flex flex-col gap-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-500 mb-1 ml-1">Work Review Required</p>
                    <div className="flex gap-3 p-1 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
                      <Button 
                        onClick={async () => {
                          try {
                            await updateTaskStatus(taskId, "reviewed");
                            toast.success("Work verified and archived");
                            await loadDetail();
                          } catch (error: any) {
                            toast.error("Verification failed");
                          }
                        }}
                        className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold h-11 rounded-xl shadow-lg shadow-emerald-500/20 gap-2 active:scale-[0.98] transition-all"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Verify Work Done
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={async () => {
                          const reason = prompt("Reason for return (rejection):");
                          if (reason === null) return;
                          try {
                            // Move back to in_progress or rejected? Usually, 'rejected' means it needs revision.
                            await updateTaskStatus(taskId, "rejected"); 
                            // Note: updateTask handles rejected_reason if passed in formData, 
                            // but updateTaskStatus only takes status.
                            // I should use updateTask directly or enhance updateTaskStatus.
                            await updateTask(taskId, { status: "rejected", rejected_reason: reason });
                            toast.success("Task returned for revision");
                            await loadDetail();
                          } catch (error: any) {
                            toast.error("Return failed");
                          }
                        }}
                        className="flex-1 font-bold h-11 rounded-xl glass hover:bg-rose-500/10 border-white/10 hover:border-rose-500/20 text-rose-500 gap-2 transition-all"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject Work
                      </Button>
                    </div>
                  </div>
                </PermissionGate>
              )}

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                    <MessageSquare className="h-3.5 w-3.5 text-primary" /> Discussion Hub
                  </h3>
                  <Badge variant="outline" className="text-[10px] opacity-40 font-black">{detail.comments.length}</Badge>
                </div>
                
                <div className="glass-card border border-white/5 overflow-hidden">
                  <ScrollArea className="h-[250px] w-full p-4">
                    {detail.comments.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center opacity-30 py-10 space-y-2">
                        <MessageSquare className="h-8 w-8" />
                        <p className="text-[10px] font-bold uppercase tracking-widest">No conversation started</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {detail.comments.map((item) => (
                          <div key={String(item.id)} className="flex gap-4 group">
                            <Avatar className="h-8 w-8 rounded-xl border border-primary/20 shadow-sm shrink-0">
                              <AvatarFallback className="bg-primary/5 text-primary text-[10px] font-bold">
                                {String((item.users as any)?.full_name ?? "U").substring(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p className="text-[11px] font-black tracking-tight text-primary/80 uppercase">
                                  {String((item.users as any)?.full_name ?? "User")}
                                </p>
                                <span className="text-[9px] text-muted-foreground font-medium opacity-60">
                                  {item.created_at ? format(new Date(item.created_at), "h:mm a") : ""}
                                </span>
                              </div>
                              <div className="bg-white/5 rounded-2xl rounded-tl-none p-3 border border-white/5 group-hover:border-white/10 transition-colors">
                                <p className="text-xs font-medium leading-relaxed text-muted-foreground/90">
                                  {String(item.comment ?? "")}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                  
                  <div className="p-4 bg-black/20 border-t border-white/5">
                    <div className="relative">
                      <Textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Strategize or provide feedback..."
                        className="min-h-[80px] bg-white/5 border-white/10 rounded-xl pr-12 text-xs font-medium placeholder:italic focus:border-primary/50 transition-all scrollbar-hide resize-none"
                      />
                      <Button 
                        size="icon" 
                        onClick={handleAddComment}
                        disabled={!comment.trim()}
                        className="absolute bottom-2 right-2 h-8 w-8 rounded-lg primary-gradient shadow-lg disabled:opacity-20 active:scale-95 transition-all"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                  <Paperclip className="h-3.5 w-3.5 text-primary" /> Assets & Resources
                </h3>
                
                <div className="space-y-4">
                  <FileUploadField
                    bucket="task-attachments"
                    label="Deploy New Asset"
                    entityType="task"
                    entityId={taskId}
                    onUploaded={async (file) => {
                      await addTaskAttachment(taskId, {
                        path: file.path,
                        fileName: file.fileName,
                        mimeType: file.mimeType,
                        fileSize: file.fileSize,
                        signedUrl: file.signedUrl,
                      });
                      await loadDetail();
                    }}
                  />
                  
                  <div className="grid grid-cols-1 gap-2">
                    {detail.attachments.length === 0 ? (
                      <div className="border border-dashed border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center opacity-30 gap-2">
                        <Paperclip className="h-6 w-6" />
                        <p className="text-[10px] font-bold uppercase tracking-widest text-center">Repository currently empty</p>
                      </div>
                    ) : (
                      detail.attachments.map((file) => (
                        <a
                          key={String(file.id)}
                          href={String(file.file_url)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between p-3 glass-card border border-white/5 hover:border-primary/20 hover:bg-primary/5 transition-all group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-xl bg-white/5 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                              {getFileIcon(String(file.mime_type))}
                            </div>
                            <div className="flex flex-col">
                              <p className="text-xs font-bold truncate max-w-[200px]">{String(file.file_name)}</p>
                              <span className="text-[9px] text-muted-foreground font-black uppercase opacity-60">
                                {String(file.mime_type?.split('/')[1] || 'FILE').toUpperCase()}
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-20 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                        </a>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-6 pb-6">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                  <Activity className="h-3.5 w-3.5 text-primary" /> Event Log
                </h3>
                
                <div className="relative space-y-8 pl-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-gradient-to-b before:from-primary/50 before:via-primary/20 before:to-transparent">
                  {detail.activity.length === 0 ? (
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-30 ml-4">Waiting for telemetry data...</p>
                  ) : (
                    detail.activity.map((log, idx) => (
                      <div key={String(log.id)} className="relative animate-in fade-in slide-in-from-left-2" style={{ animationDelay: `${idx * 100}ms` }}>
                        <div className={cn(
                          "absolute -left-7 top-1 h-3 w-3 rounded-full border-2 border-black z-10",
                          idx === 0 ? "bg-primary shadow-[0_0_10px_rgba(255,184,0,0.5)]" : "bg-white/20"
                        )} />
                        <div className="flex flex-col gap-1">
                          <p className="text-xs font-black uppercase tracking-widest text-primary/80 leading-none">
                            {String(log.action).replace(/_/g, " ")}
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-muted-foreground/60 font-medium italic">
                            <Clock className="h-3 w-3 opacity-50" />
                            {format(new Date(String(log.created_at)), "MMM d, h:mm:ss a")}
                          </div>
                          {log.details && (
                            <p className="mt-1 text-[11px] text-muted-foreground/80 leading-relaxed font-medium">
                              {String(log.details)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-40 opacity-30 gap-3">
              <AlertCircle className="h-12 w-12" />
              <p className="text-xs font-bold uppercase tracking-widest">Quantum data retrieval failed</p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
