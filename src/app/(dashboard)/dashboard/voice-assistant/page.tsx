// ============================================
// AI Voice Command Center — Dashboard Page
// Full voice session history, analytics, reports
// ============================================
"use client";

import { useState, useEffect } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { useSession } from "@/components/auth-provider";
import { usePermission } from "@/hooks/use-permission";
import {
  Bot,
  Mic,
  FileText,
  Clock,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
  Sparkles,
  History,
  Volume2,
  Eye,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";

interface VoiceSession {
  id: string;
  session_type: string;
  status: string;
  started_at: string;
  ended_at: string | null;
  total_commands: number;
  total_actions_executed: number;
}

interface VoiceCommand {
  id: string;
  raw_transcript: string;
  intent: string;
  intent_confidence: number;
  ai_response: string;
  action_required: boolean;
  action_executed: boolean;
  created_at: string;
}

interface AIReport {
  id: string;
  report_type: string;
  title: string;
  content: string;
  status: string;
  created_at: string;
}

interface AttendanceAction {
  id: string;
  action_type: string;
  attendance_date: string;
  check_in_time: string | null;
  check_out_time: string | null;
  correction_reason: string | null;
  user_confirmed: boolean;
  created_at: string;
}

export default function VoiceCommandCenterPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const [sessions, setSessions] = useState<VoiceSession[]>([]);
  const [reports, setReports] = useState<AIReport[]>([]);
  const [attendanceActions, setAttendanceActions] = useState<AttendanceAction[]>([]);
  const [selectedSession, setSelectedSession] = useState<VoiceSession | null>(null);
  const [sessionCommands, setSessionCommands] = useState<VoiceCommand[]>([]);
  const [stats, setStats] = useState({
    totalSessions: 0,
    totalCommands: 0,
    totalActions: 0,
    totalReports: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user?.id) loadData();
  }, [user?.id]);

  async function loadData() {
    setIsLoading(true);
    const supabase = createAdminClient();

    const [sessionsRes, reportsRes, actionsRes] = await Promise.all([
      supabase
        .from("ai_voice_sessions")
        .select("*")
        .eq("user_id", user!.id)
        .order("started_at", { ascending: false })
        .limit(20),
      supabase
        .from("ai_generated_reports")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("ai_attendance_actions")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    const sessionData = (sessionsRes.data || []) as VoiceSession[];
    setSessions(sessionData);
    setReports((reportsRes.data || []) as AIReport[]);
    setAttendanceActions((actionsRes.data || []) as AttendanceAction[]);

    setStats({
      totalSessions: sessionData.length,
      totalCommands: sessionData.reduce((s, x) => s + (x.total_commands || 0), 0),
      totalActions: sessionData.reduce((s, x) => s + (x.total_actions_executed || 0), 0),
      totalReports: (reportsRes.data || []).length,
    });

    setIsLoading(false);
  }

  async function loadSessionCommands(session: VoiceSession) {
    setSelectedSession(session);
    const supabase = createAdminClient();
    const { data } = await supabase
      .from("ai_voice_commands")
      .select("*")
      .eq("session_id", session.id)
      .order("created_at", { ascending: true });
    setSessionCommands((data || []) as VoiceCommand[]);
  }

  async function submitReport(reportId: string) {
    const supabase = createAdminClient();
    await supabase
      .from("ai_generated_reports")
      .update({ status: "submitted", submitted_at: new Date().toISOString() })
      .eq("id", reportId);
    loadData();
  }

  const statCards = [
    { label: "Voice Sessions", value: stats.totalSessions, icon: Mic, color: "from-cyan-500 to-blue-500", bg: "bg-cyan-500/10" },
    { label: "Commands Processed", value: stats.totalCommands, icon: Volume2, color: "from-violet-500 to-purple-500", bg: "bg-violet-500/10" },
    { label: "Actions Executed", value: stats.totalActions, icon: CheckCircle2, color: "from-emerald-500 to-green-500", bg: "bg-emerald-500/10" },
    { label: "AI Reports", value: stats.totalReports, icon: FileText, color: "from-amber-500 to-orange-500", bg: "bg-amber-500/10" },
  ];

  return (
    <PermissionGate permission="voice_assistant:access" fallback={<AccessDenied />}>
      {isLoading ? (
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-500 flex items-center justify-center animate-pulse">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <p className="text-sm text-slate-400">Loading Voice Command Center...</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6 p-1">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-500 flex items-center justify-center shadow-lg shadow-violet-500/20">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">AI Voice Assistant</h1>
            <p className="text-sm text-slate-400">Voice sessions, AI-generated reports & attendance actions</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs font-medium text-emerald-400">AI Online</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <div key={stat.label} className="glass-card p-4 rounded-xl border border-white/5">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-9 h-9 rounded-lg ${stat.bg} flex items-center justify-center`}>
                <stat.icon className={`w-4 h-4 bg-gradient-to-r ${stat.color} bg-clip-text`} style={{ color: "inherit" }} />
              </div>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <p className="text-2xl font-bold text-white">{stat.value}</p>
            <p className="text-xs text-slate-400 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Sessions List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <History className="w-4 h-4 text-cyan-400" />
            <h2 className="text-lg font-semibold text-white">Recent Voice Sessions</h2>
          </div>

          {sessions.length === 0 ? (
            <div className="glass-card rounded-xl p-8 text-center border border-white/5">
              <Mic className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <p className="text-sm text-slate-400">No voice sessions yet. Use the AI Assistant to get started!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className="glass-card rounded-xl p-4 border border-white/5 hover:border-cyan-500/20 transition-colors cursor-pointer"
                  onClick={() => loadSessionCommands(session)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        session.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : session.status === "active"
                            ? "bg-cyan-500/10 text-cyan-400"
                            : "bg-slate-500/10 text-slate-400"
                      }`}>
                        <Bot className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white capitalize">
                          {session.session_type.replace(/_/g, " ")} Session
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(session.started_at).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-slate-400">
                      <span>{session.total_commands} cmds</span>
                      <span>{session.total_actions_executed} actions</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                        session.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : session.status === "active"
                            ? "bg-cyan-500/10 text-cyan-400"
                            : "bg-red-500/10 text-red-400"
                      }`}>
                        {session.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Session Detail Dialog */}
          {selectedSession && (
            <Dialog open={!!selectedSession} onOpenChange={() => setSelectedSession(null)}>
              <DialogContent className="max-w-2xl bg-slate-950 border-white/10 text-white max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Bot className="w-5 h-5 text-cyan-400" />
                    Session Transcript
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-3 mt-4">
                  {sessionCommands.map((cmd) => (
                    <div key={cmd.id} className="space-y-2">
                      {/* User message */}
                      <div className="flex justify-end">
                        <div className="max-w-[80%] px-4 py-2 rounded-2xl rounded-br-sm bg-violet-600 text-sm text-white">
                          {cmd.raw_transcript}
                        </div>
                      </div>
                      {/* AI response */}
                      {cmd.ai_response && (
                        <div className="flex gap-2">
                          <Sparkles className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-1" />
                          <div className="max-w-[80%] px-4 py-2 rounded-2xl rounded-bl-sm bg-slate-800 text-sm text-slate-200 border border-white/5">
                            <span className="inline-block mb-1 text-[10px] font-semibold uppercase text-cyan-400 tracking-wider">
                              {cmd.intent.replace(/_/g, " ")} ({Math.round(cmd.intent_confidence * 100)}%)
                            </span>
                            <div className="whitespace-pre-wrap">{cmd.ai_response.slice(0, 500)}</div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {sessionCommands.length === 0 && (
                    <p className="text-center text-sm text-slate-500 py-8">No commands recorded in this session.</p>
                  )}
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* AI Reports */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-amber-400" />
              <h2 className="text-lg font-semibold text-white">AI Reports</h2>
            </div>
            {reports.length === 0 ? (
              <div className="glass-card rounded-xl p-6 text-center border border-white/5">
                <FileText className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500">No AI-generated reports yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {reports.map((report) => (
                  <div key={report.id} className="glass-card rounded-xl p-3 border border-white/5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{report.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {new Date(report.created_at).toLocaleDateString("en-IN")}
                        </p>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium flex-shrink-0 ${
                        report.status === "draft"
                          ? "bg-amber-500/10 text-amber-400"
                          : report.status === "submitted"
                            ? "bg-blue-500/10 text-blue-400"
                            : "bg-emerald-500/10 text-emerald-400"
                      }`}>
                        {report.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-2 line-clamp-2">{report.content}</p>
                    {report.status === "draft" && (
                      <Button
                        size="sm"
                        className="mt-2 h-7 text-xs bg-violet-600 hover:bg-violet-500 w-full"
                        onClick={() => submitReport(report.id)}
                      >
                        Submit Report
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Attendance Actions */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-green-400" />
              <h2 className="text-lg font-semibold text-white">AI Attendance</h2>
            </div>
            {attendanceActions.length === 0 ? (
              <div className="glass-card rounded-xl p-6 text-center border border-white/5">
                <Clock className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-500">No AI attendance actions</p>
              </div>
            ) : (
              <div className="space-y-2">
                {attendanceActions.map((action) => (
                  <div key={action.id} className="glass-card rounded-xl p-3 border border-white/5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {action.action_type === "correction" ? (
                          <AlertTriangle className="w-4 h-4 text-orange-400" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        )}
                        <span className="text-sm font-medium text-white capitalize">
                          {action.action_type.replace(/_/g, " ")}
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {new Date(action.attendance_date).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <div className="flex gap-4 mt-1.5 text-xs text-slate-400">
                      {action.check_in_time && <span>In: {action.check_in_time}</span>}
                      {action.check_out_time && <span>Out: {action.check_out_time}</span>}
                    </div>
                    {action.correction_reason && (
                      <p className="text-[10px] text-orange-400/70 mt-1 truncate">{action.correction_reason}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
      )}
    </PermissionGate>
  );
}
