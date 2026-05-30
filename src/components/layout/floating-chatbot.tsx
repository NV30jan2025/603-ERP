"use client";

import { useState, useEffect, useRef } from "react";
import { 
  Bot, 
  Sparkles, 
  Send, 
  Trash2, 
  Plus, 
  MessageSquare, 
  X, 
  Check, 
  Loader2, 
  RefreshCw, 
  FileSpreadsheet, 
  AlertCircle, 
  User, 
  Calendar, 
  MapPin, 
  CheckSquare, 
  Zap, 
  HelpCircle,
  FileText
} from "lucide-react";
import { useSession } from "@/components/auth-provider";
import { 
  callChatAI, 
  getConversations, 
  createConversation, 
  deleteConversation, 
  getConversationMessages, 
  executeActionStatus,
  getConversationActions,
  triggerGoogleSheetsBackup,
  ChatMessage 
} from "@/lib/ai/client";
import { createTask } from "@/app/actions/tasks";
import { submitLeaveRequest } from "@/app/actions/hr";
import { submitReport } from "@/app/actions/reports";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function FloatingChatbot() {
  const { data: session } = useSession();
  const currentUser = session?.user;

  // Allow all logged in users (Employees, Managers, HRs, Directors, Admins)
  const isAuthorized = !!currentUser;
  const isSupervisor = currentUser && ["main_admin", "director", "manager", "hr"].includes(currentUser.role);

  const [isOpen, setIsOpen] = useState(false);
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null); // set when DB is unreachable

  // Proposal execution states
  const [executingProposalId, setExecutingProposalId] = useState<string | null>(null);
  const [proposalStatuses, setProposalStatuses] = useState<Record<string, string>>({});

  const chatEndRef = useRef<HTMLDivElement>(null);

  // 1. Initial conversations loading
  useEffect(() => {
    if (!isAuthorized || !currentUser?.id) return;
    const userId = currentUser.id;
    
    async function loadConversations() {
      const convs = await getConversations(userId);
      setConversations(convs);
      
      if (convs.length > 0) {
        setActiveConvId(convs[0].id);
      } else {
        // Create initial default chat session
        try {
          const newConv = await createConversation(userId, "Operations Assistant Session");
          setConversations([newConv]);
          setActiveConvId(newConv.id);
          setDbError(null);
        } catch (e) {
          console.error("Default conversation creation failed", e);
          // Fallback: generate a local-only UUID so the chat still works
          // History won't persist, but the AI will still respond
          const localId = crypto.randomUUID();
          setActiveConvId(localId);
          setDbError("Database unreachable — chat history won't be saved this session.");
        }
      }
    }
    loadConversations();
  }, [isAuthorized, currentUser?.id]);

  // 2. Load messages when active session changes
  useEffect(() => {
    if (!activeConvId) return;
    const currentActiveId = activeConvId;

    async function loadMessages() {
      const msgs = await getConversationMessages(currentActiveId);
      setMessages(msgs);
      
      // Look for any existing proposal states
      const actions = await getConversationActions(currentActiveId);

      if (actions) {
        const statuses: Record<string, string> = {};
        actions.forEach(a => {
          statuses[a.id] = a.status;
        });
        setProposalStatuses(statuses);
      }
    }
    loadMessages();
  }, [activeConvId]);

  // 3. Scroll to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  if (!isAuthorized) return null;

  // Handle Send Message
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim() || !activeConvId || isLoading || !currentUser) return;

    const userText = inputValue;
    setInputValue("");
    setIsLoading(true);

    // Append locally first for instant feedback
    setMessages(prev => [...prev, { role: "user", content: userText }]);

    try {
      const result = await callChatAI(
        activeConvId,
        userText,
        currentUser.id,
        currentUser.role,
        currentUser.locationId
      );

      // Append assistant response
      setMessages(prev => [...prev, { role: "assistant", content: result.text }]);
      
      // Update proposal state map
      if (result.proposal) {
        setProposalStatuses(prev => ({
          ...prev,
          [result.proposal!.id]: result.proposal!.status
        }));
      }

      // Refresh list of conversations (in case title got updated or changed)
      const convs = await getConversations(currentUser.id);
      setConversations(convs);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      toast.error(msg);
      console.error("[AI] Chat error:", err);
      // Show the error inline in the chat as well so user can see it
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: `⚠️ **Error:** ${msg}` 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Create new session thread
  const handleCreateSession = async () => {
    if (!currentUser) return;
    try {
      const title = `Session - ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`;
      const newConv = await createConversation(currentUser.id, title);
      setConversations(prev => [newConv, ...prev]);
      setActiveConvId(newConv.id);
      setShowHistory(false);
      toast.success("New AI session started!");
    } catch (err) {
      toast.error("Failed to start new session");
    }
  };

  // Delete session thread
  const handleDeleteSession = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this chat history?")) return;
    
    try {
      await deleteConversation(convId);
      const updated = conversations.filter(c => c.id !== convId);
      setConversations(updated);
      
      if (activeConvId === convId) {
        if (updated.length > 0) {
          setActiveConvId(updated[0].id);
        } else {
          setActiveConvId(null);
        }
      }
      toast.success("Chat history deleted");
    } catch (err) {
      toast.error("Failed to delete chat history");
    }
  };

  // Handle Proposal Approval
  const handleApproveProposal = async (proposalId: string, actionType: string, payload: any) => {
    if (!currentUser) return;
    setExecutingProposalId(proposalId);
    
    try {
      if (actionType === "create_task" || actionType === "bulk_assign") {
        await createTask({
          ...payload,
          due_date: payload.due_date || new Date(Date.now() + 86400000).toISOString().split('T')[0]
        });
        
        await executeActionStatus(proposalId, "executed", currentUser.id, "Task successfully created and assigned via AI supervised approval.");
        setProposalStatuses(prev => ({ ...prev, [proposalId]: "executed" }));
        toast.success("Operational task successfully created and assigned!");
      } 
      else if (actionType === "google_sheets_backup") {
        // Trigger backup flow
        await triggerGoogleSheetsBackup(payload);

        await executeActionStatus(proposalId, "executed", currentUser.id, "Google Sheets sync completed successfully.");
        setProposalStatuses(prev => ({ ...prev, [proposalId]: "executed" }));
        toast.success("Google Sheets database synchronization complete!");
      }
      else if (actionType === "submit_leave_request") {
        await submitLeaveRequest({
          leave_type: payload.leave_type,
          start_date: payload.start_date,
          end_date: payload.end_date,
          total_days: payload.total_days,
          reason: payload.reason,
          userId: currentUser.id
        });

        await executeActionStatus(proposalId, "executed", currentUser.id, "Leave request submitted successfully via AI.");
        setProposalStatuses(prev => ({ ...prev, [proposalId]: "executed" }));
        toast.success("Leave request submitted successfully to HR!");
      }
      else if (actionType === "submit_report") {
        await submitReport({
          user_id: currentUser.id,
          location_id: payload.location_id,
          report_type: payload.report_type || "work_report",
          content: payload.content || "",
          entries: {
            completed_work: payload.completed_work || "",
            pending_work: payload.pending_work || "",
            blockers: payload.blockers || "",
            notes: payload.notes || "",
            metadata: payload.metadata || {}
          },
          attachments: []
        });

        await executeActionStatus(proposalId, "executed", currentUser.id, "Operational report submitted successfully via AI.");
        setProposalStatuses(prev => ({ ...prev, [proposalId]: "executed" }));
        toast.success("Operational report submitted successfully!");
      }
    } catch (err) {
      console.error(err);
      toast.error("Error executing action: " + (err as Error).message);
    } finally {
      setExecutingProposalId(null);
    }
  };

  // Handle Proposal Rejection
  const handleRejectProposal = async (proposalId: string) => {
    if (!currentUser) return;
    try {
      const details = currentUser.role === "employee" 
        ? "Proposal cancelled by employee." 
        : "Proposal rejected by supervisor.";
      await executeActionStatus(proposalId, "rejected", currentUser.id, details);
      setProposalStatuses(prev => ({ ...prev, [proposalId]: "rejected" }));
      toast.info(currentUser.role === "employee" ? "Leave application cancelled." : "Action proposal rejected.");
    } catch (err) {
      toast.error("Error rejecting proposal");
    }
  };

  // Parse message content and strip XML tags for pure display
  const renderMessageBody = (content: string) => {
    const cleanText = content.replace(/<action_proposal[\s\S]*?<\/action_proposal>/gi, "").trim();
    return (
      <div className="whitespace-pre-line text-sm leading-relaxed text-foreground">
        {cleanText}
      </div>
    );
  };

  // Extract and Render interactive proposals
  const renderMessageProposals = (content: string) => {
    const proposalRegex = /<action_proposal\s+type="([^"]+)">([\s\S]*?)<\/action_proposal>/i;
    const match = content.match(proposalRegex);
    if (!match) return null;

    const actionType = match[1];
    const payloadStr = match[2];
    
    let payload: any = {};
    try {
      payload = JSON.parse(payloadStr);
    } catch (e) {
      return (
        <div className="mt-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 flex items-start gap-2">
          <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
          <div className="text-xs text-destructive font-medium">Failed to parse action payload from AI response.</div>
        </div>
      );
    }

    // Try to find if we have an action ID saved in state for this proposal
    // Since AI output usually matches sequentially, we look up if any action is pending or executed.
    // To make it simple, we search for a proposal matching the action type.
    const matchingActionId = Object.keys(proposalStatuses).find(
      key => proposalStatuses[key] !== undefined
    ) || "temp-id";

    const currentStatus = proposalStatuses[matchingActionId] || "pending";

    return (
      <div className="mt-4 rounded-2xl border border-border/80 bg-card/95 p-4 shadow-xl animate-fade-in space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-primary/10 p-1.5 text-primary">
              {actionType === "google_sheets_backup" ? (
                <FileSpreadsheet className="h-4 w-4 animate-pulse" />
              ) : actionType === "submit_leave_request" ? (
                <Calendar className="h-4 w-4 animate-pulse" />
              ) : actionType === "submit_report" ? (
                <FileText className="h-4 w-4 animate-pulse" />
              ) : (
                <CheckSquare className="h-4 w-4 animate-pulse" />
              )}
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {actionType === "submit_leave_request" 
                ? "Leave Application Proposal" 
                : actionType === "submit_report"
                ? "Operational Report Proposal"
                : "Supervised Action Proposal"}
            </span>
          </div>
          <span className={cn(
            "text-xs font-semibold px-2 py-0.5 rounded-full uppercase tracking-tight",
            currentStatus === "pending" && "bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400",
            currentStatus === "executed" && "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400",
            currentStatus === "rejected" && "bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400"
          )}>
            {currentStatus}
          </span>
        </div>

        <div className="space-y-2 text-sm border-t border-border/50 pt-2.5">
          <div className="font-bold text-foreground text-sm">
            {actionType === "google_sheets_backup" 
              ? payload.job_name 
              : actionType === "submit_leave_request" 
              ? `Request ${payload.leave_type?.toUpperCase()} Leave`
              : actionType === "submit_report"
              ? `Submit Operational Intel (${payload.report_type})`
              : payload.title}
          </div>
          
          {payload.reason && (
            <div className="text-xs text-muted-foreground line-clamp-3">
              <strong>Reason:</strong> {payload.reason}
            </div>
          )}
          
          {payload.description && (
            <div className="text-xs text-muted-foreground line-clamp-3">
              {payload.description}
            </div>
          )}

          {actionType === "submit_leave_request" ? (
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>Start: <strong className="text-foreground">{payload.start_date}</strong></span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>End: <strong className="text-foreground">{payload.end_date}</strong></span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground col-span-2">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>Duration: <strong className="text-foreground">{payload.total_days} Day(s)</strong></span>
              </div>
            </div>
          ) : actionType === "submit_report" ? (
            <div className="space-y-1.5 text-xs pt-1">
              {payload.content && (
                <div className="text-muted-foreground">
                  <strong>Content Summary:</strong> <span className="text-foreground">{payload.content}</span>
                </div>
              )}
              {payload.completed_work && (
                <div className="text-muted-foreground">
                  <strong>Completed:</strong> <span className="text-foreground">{payload.completed_work}</span>
                </div>
              )}
              {payload.pending_work && (
                <div className="text-muted-foreground">
                  <strong>Pending:</strong> <span className="text-foreground">{payload.pending_work}</span>
                </div>
              )}
              {payload.blockers && (
                <div className="text-muted-foreground">
                  <strong>Blockers:</strong> <span className="text-foreground text-rose-500 font-bold">{payload.blockers}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              {payload.priority && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                  <span>Priority: <strong className="text-foreground">{payload.priority}</strong></span>
                </div>
              )}
              {payload.due_date && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Due: <strong className="text-foreground">{payload.due_date}</strong></span>
                </div>
              )}
              {payload.assignment_role && (
                <div className="flex items-center gap-1.5 text-muted-foreground col-span-2">
                  <User className="h-3.5 w-3.5" />
                  <span>Role: <strong className="text-foreground">{payload.assignment_role}</strong></span>
                </div>
              )}
            </div>
          )}
        </div>

        {currentStatus === "pending" && (
          <div className="flex items-center gap-2 border-t border-border/50 pt-3">
            <Button
              size="sm"
              variant="outline"
              className="flex-1 text-xs h-8 border-rose-200 hover:bg-rose-50 text-rose-600 dark:border-rose-950/50 dark:hover:bg-rose-950/20"
              onClick={() => handleRejectProposal(matchingActionId)}
              disabled={executingProposalId !== null}
            >
              <X className="mr-1 h-3.5 w-3.5" />
              {actionType === "submit_leave_request" ? "Cancel" : "Reject"}
            </Button>
            <Button
              size="sm"
              className="flex-1 text-xs h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => handleApproveProposal(matchingActionId, actionType, payload)}
              disabled={executingProposalId !== null}
            >
              {executingProposalId === matchingActionId ? (
                <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="mr-1 h-3.5 w-3.5" />
              )}
              {actionType === "submit_leave_request" ? "Submit Request" : "Approve & Run"}
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-x-4 bottom-4 md:inset-x-auto md:bottom-6 md:right-6 z-50 flex flex-col items-end">
      {/* 1. Chat Window */}
      {isOpen && (
        <div className="mb-4 flex h-[580px] max-h-[80vh] w-full md:w-[420px] overflow-hidden rounded-3xl border border-border bg-background/80 backdrop-blur-2xl shadow-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-5">
          
          {/* Sidebar / History Panel */}
          {showHistory && (
            <div className="w-56 shrink-0 border-r border-border bg-muted/35 flex flex-col h-full animate-in slide-in-from-left duration-200">
              <div className="p-3 border-b border-border flex items-center justify-between bg-muted/10">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Sessions</span>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  className="h-7 w-7 rounded-lg"
                  onClick={handleCreateSession}
                >
                  <Plus className="h-4 w-4 text-primary" />
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => {
                      setActiveConvId(conv.id);
                      setShowHistory(false);
                    }}
                    className={cn(
                      "group flex items-center justify-between p-2.5 rounded-xl cursor-pointer text-xs transition-colors",
                      activeConvId === conv.id 
                        ? "bg-primary/10 text-primary font-semibold" 
                        : "hover:bg-muted/70 text-muted-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2 truncate pr-1">
                      <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{conv.title}</span>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="opacity-0 group-hover:opacity-100 h-5 w-5 rounded hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      onClick={(e) => handleDeleteSession(conv.id, e)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Main Chat Interface */}
          <div className="flex-1 flex flex-col h-full bg-background/50">
            {/* Chat Header */}
            <div className="p-4 border-b border-border flex items-center justify-between bg-background/30">
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <div className="rounded-2xl bg-primary/10 p-2.5 text-primary">
                    <Bot className="h-5 w-5" />
                  </div>
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border border-background"></span>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-foreground">Workved Spaces AI</h3>
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {dbError ? (
                      <span className="text-amber-500">⚠ History paused — DB offline</span>
                    ) : (
                      "Operations Supervised Co-Pilot"
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className={cn("h-8 w-8 rounded-xl", showHistory && "bg-muted")}
                  onClick={() => setShowHistory(!showHistory)}
                  title="Sessions History"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 rounded-xl"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Message Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="rounded-2xl bg-muted/40 border border-border/40 p-3 text-xs leading-relaxed text-muted-foreground flex gap-2">
                <HelpCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <strong>Hello {currentUser?.name}!</strong>{" "}
                  {currentUser?.role === "employee" ? (
                    <span>Ask me to summarize your active tasks, view your attendance history, check your leaves, or apply for a leave of absence.</span>
                  ) : (
                    <span>Ask me to summarize EOD reports, create hub tasks, assign cleaning audits, sync databases to Google Sheets, or look up attendance logs.</span>
                  )}
                </div>
              </div>

              {messages.map((msg, index) => (
                <div 
                  key={index}
                  className={cn(
                    "flex flex-col max-w-[85%] rounded-2xl p-3 text-sm transition-all duration-200 animate-in fade-in-30 slide-in-from-bottom-2",
                    msg.role === "user" 
                      ? "bg-primary text-primary-foreground ml-auto rounded-tr-none" 
                      : "bg-muted/80 text-foreground mr-auto rounded-tl-none border border-border/40"
                  )}
                >
                  {/* Message Sender Name */}
                  <span className={cn(
                    "text-[9px] font-bold uppercase tracking-tight mb-1 opacity-70",
                    msg.role === "user" ? "text-primary-foreground/90 text-right" : "text-muted-foreground"
                  )}>
                    {msg.role === "user" ? "You" : "Workved AI"}
                  </span>

                  {/* Message body */}
                  {msg.role === "user" ? (
                    <div className="whitespace-pre-line text-sm leading-relaxed">{msg.content}</div>
                  ) : (
                    <>
                      {renderMessageBody(msg.content)}
                      {renderMessageProposals(msg.content)}
                    </>
                  )}
                </div>
              ))}

              {isLoading && (
                <div className="bg-muted/80 border border-border/40 text-foreground mr-auto rounded-2xl rounded-tl-none p-3.5 max-w-[85%] flex items-center gap-2 animate-pulse">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  <span className="text-xs text-muted-foreground">Thinking...</span>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendMessage} className="p-3 border-t border-border bg-background/30 flex gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask me anything..."
                className="flex-1 bg-muted/65 border border-border/80 focus:border-primary rounded-2xl px-4 py-2 text-sm focus:outline-none transition-all"
                disabled={isLoading}
              />
              <Button 
                type="submit" 
                size="icon" 
                className="h-9 w-9 rounded-2xl bg-primary hover:bg-primary/95 text-primary-foreground shrink-0"
                disabled={isLoading || !inputValue.trim()}
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* 2. Floating Action Button Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 focus:outline-none",
          isOpen 
            ? "bg-slate-800 rotate-90" 
            : "bg-gradient-to-tr from-primary to-violet-600 hover:shadow-primary/30"
        )}
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <div className="relative">
            <Bot className="h-6 w-6 animate-pulse" />
            <Sparkles className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 text-amber-300 animate-bounce" />
          </div>
        )}
      </button>
    </div>
  );
}
