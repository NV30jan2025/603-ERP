"use client";

import { useSession } from "@/components/auth-provider";
import { useRealtime } from "@/hooks/use-realtime";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { hasPermission } from "@/lib/auth/permissions";
import { getEscalationIncidents, getEscalationRules, getEscalationStats, createEscalationRule, resolveEscalation, updateIncidentStatus } from "@/app/actions/escalations";
import { toast } from "sonner";
import type { UserRole } from "@/types";
import {
  AlertTriangle, Shield, Plus, Clock, User, CheckCircle2, XCircle,
  ChevronRight, Flame, Zap, AlertCircle, Eye, Settings,
} from "lucide-react";

const SEVERITY: Record<string, { color: string; icon: React.ElementType }> = {
  low: { color: "bg-slate-500/10 text-slate-400 border-slate-500/20", icon: AlertCircle },
  medium: { color: "bg-amber-500/10 text-amber-400 border-amber-500/20", icon: AlertTriangle },
  high: { color: "bg-orange-500/10 text-orange-400 border-orange-500/20", icon: Flame },
  critical: { color: "bg-rose-500/10 text-rose-400 border-rose-500/20", icon: Zap },
};

const STATUS_COLORS: Record<string, string> = {
  open: "bg-rose-500/10 text-rose-400 border-rose-500/20",
  acknowledged: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  investigating: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  resolved: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  dismissed: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const hrs = Math.floor(diff / 3600000);
  if (hrs < 1) return `${Math.floor(diff / 60000)}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function EscalationsPage() {
  const { data: session } = useSession();
  const role = (session?.user?.role ?? "employee") as UserRole;
  const [incidents, setIncidents] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showNewRule, setShowNewRule] = useState(false);
  const [resolveId, setResolveId] = useState<string | null>(null);
  const [resolveNotes, setResolveNotes] = useState("");
  const [ruleForm, setRuleForm] = useState({ name: "", trigger_type: "late_attendance", threshold_value: 3, threshold_unit: "count", escalate_to_role: "hr", description: "" });

  useEffect(() => { loadData(); }, []);

  // ── Realtime: auto-refresh on escalation_incidents & escalation_rules changes ──
  useRealtime({
    table: "escalation_incidents",
    onData: () => loadData(),
  });
  useRealtime({
    table: "escalation_rules",
    onData: () => loadData(),
  });

  async function loadData() {
    setLoading(true);
    try {
      const [inc, rul, st] = await Promise.all([getEscalationIncidents(), getEscalationRules(), getEscalationStats()]);
      setIncidents(inc); setRules(rul); setStats(st);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }

  async function handleCreateRule() {
    try {
      await createEscalationRule(ruleForm);
      toast.success("Rule created!"); setShowNewRule(false); loadData();
    } catch (e: any) { toast.error(e.message); }
  }

  async function handleResolve() {
    if (!resolveId) return;
    try {
      await resolveEscalation(resolveId, resolveNotes);
      toast.success("Escalation resolved!"); setResolveId(null); setResolveNotes(""); loadData();
    } catch (e: any) { toast.error(e.message); }
  }

  async function handleAcknowledge(id: string) {
    try { await updateIncidentStatus(id, "acknowledged"); toast.success("Acknowledged"); loadData(); }
    catch (e: any) { toast.error(e.message); }
  }

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-20">
      {/* Header */}
      <div className="relative pt-4">
        <div className="absolute -top-20 -left-20 h-72 w-72 bg-rose-500/10 rounded-full blur-[100px] animate-pulse" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-rose-500/20 flex items-center justify-center border border-rose-500/20">
                <AlertTriangle className="h-5 w-5 text-rose-400" />
              </div>
              <Badge variant="outline" className="bg-rose-500/5 text-rose-400 border-rose-500/20 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">Escalation Engine</Badge>
            </div>
            <h1 className="text-4xl md:text-5xl font-[1000] tracking-tighter">Escalations</h1>
            <p className="text-muted-foreground/70 text-lg">Automated incident detection and resolution tracking</p>
          </div>
          {hasPermission(role, "escalations:create") && (
            <Dialog open={showNewRule} onOpenChange={setShowNewRule}>
              <DialogTrigger asChild>
                <Button className="primary-gradient rounded-2xl gap-2 font-bold shadow-xl shadow-primary/30"><Settings className="h-4 w-4" /> New Rule</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader><DialogTitle>Create Escalation Rule</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-4">
                  <Input placeholder="Rule name..." value={ruleForm.name} onChange={e => setRuleForm({ ...ruleForm, name: e.target.value })} />
                  <Textarea placeholder="Description..." value={ruleForm.description} onChange={e => setRuleForm({ ...ruleForm, description: e.target.value })} />
                  <div className="grid grid-cols-2 gap-3">
                    <Select value={ruleForm.trigger_type} onValueChange={v => setRuleForm({ ...ruleForm, trigger_type: v ?? "late_attendance" })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="late_attendance">Late Attendance</SelectItem>
                        <SelectItem value="absent_streak">Absent Streak</SelectItem>
                        <SelectItem value="task_overdue">Task Overdue</SelectItem>
                        <SelectItem value="approval_delayed">Approval Delayed</SelectItem>
                        <SelectItem value="leave_abuse">Leave Pattern</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input type="number" placeholder="Threshold" value={ruleForm.threshold_value} onChange={e => setRuleForm({ ...ruleForm, threshold_value: Number(e.target.value) })} />
                  </div>
                  <Select value={ruleForm.escalate_to_role} onValueChange={v => setRuleForm({ ...ruleForm, escalate_to_role: v ?? "hr" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hr">HR</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="director">Director</SelectItem>
                      <SelectItem value="main_admin">Main Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={handleCreateRule} className="w-full primary-gradient rounded-xl font-bold">Create Rule</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-4">
          {[
            { label: "Open", value: stats.open, color: "text-rose-400", bg: "bg-rose-500/10" },
            { label: "Acknowledged", value: stats.acknowledged, color: "text-amber-400", bg: "bg-amber-500/10" },
            { label: "Resolved", value: stats.resolved, color: "text-emerald-400", bg: "bg-emerald-500/10" },
            { label: "Critical", value: stats.critical, color: "text-red-400", bg: "bg-red-500/10" },
          ].map(s => (
            <Card key={s.label} className="glass-card premium-border">
              <CardContent className="p-5 flex items-center gap-4">
                <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center", s.bg)}>
                  <span className={cn("text-2xl font-[1000]", s.color)}>{s.value}</span>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground/50">{s.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Tabs defaultValue="incidents" className="space-y-6">
        <TabsList className="glass rounded-2xl p-1.5">
          <TabsTrigger value="incidents" className="rounded-xl gap-2 font-bold"><AlertTriangle className="h-4 w-4" />Incidents</TabsTrigger>
          <TabsTrigger value="rules" className="rounded-xl gap-2 font-bold"><Shield className="h-4 w-4" />Rules</TabsTrigger>
        </TabsList>

        <TabsContent value="incidents" className="space-y-4">
          {loading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />) :
            incidents.length === 0 ? (
              <Card className="glass-card premium-border"><CardContent className="py-16 text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-400/30 mx-auto mb-4" />
                <p className="text-lg font-bold text-muted-foreground/40">No active escalations</p>
              </CardContent></Card>
            ) : incidents.map(inc => {
              const sev = SEVERITY[inc.severity] || SEVERITY.medium;
              const SevIcon = sev.icon;
              return (
                <Card key={inc.id} className={cn("glass-card premium-border card-hover overflow-hidden", inc.severity === "critical" && "border-l-4 border-l-rose-500")}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-3 flex-wrap">
                          <SevIcon className={cn("h-5 w-5", inc.severity === "critical" ? "text-rose-400 animate-pulse" : "text-amber-400")} />
                          <h3 className="font-black tracking-tight">{inc.title}</h3>
                          <Badge variant="outline" className={cn("text-[10px] font-bold", sev.color)}>{inc.severity?.toUpperCase()}</Badge>
                          <Badge variant="outline" className={cn("text-[10px] font-bold", STATUS_COLORS[inc.status])}>{inc.status}</Badge>
                        </div>
                        {inc.description && <p className="text-sm text-muted-foreground/70 line-clamp-2">{inc.description}</p>}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground/50">
                          {inc.affected_user && <span className="flex items-center gap-1"><User className="h-3 w-3" />{inc.affected_user.full_name}</span>}
                          <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{timeAgo(inc.created_at)}</span>
                          {inc.rule && <span>Rule: {inc.rule.name}</span>}
                        </div>
                      </div>
                      {hasPermission(role, "escalations:resolve") && inc.status !== "resolved" && (
                        <div className="flex gap-2 flex-shrink-0">
                          {inc.status === "open" && <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => handleAcknowledge(inc.id)}><Eye className="h-3 w-3 mr-1" />Ack</Button>}
                          <Button size="sm" className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700" onClick={() => setResolveId(inc.id)}><CheckCircle2 className="h-3 w-3 mr-1" />Resolve</Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
        </TabsContent>

        <TabsContent value="rules" className="space-y-4">
          {loading ? Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />) :
            rules.length === 0 ? (
              <Card className="glass-card premium-border"><CardContent className="py-16 text-center">
                <Shield className="h-12 w-12 text-muted-foreground/20 mx-auto mb-4" />
                <p className="text-lg font-bold text-muted-foreground/40">No escalation rules configured</p>
              </CardContent></Card>
            ) : rules.map(rule => (
              <Card key={rule.id} className="glass-card premium-border card-hover">
                <CardContent className="p-5 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center"><Shield className="h-5 w-5 text-violet-400" /></div>
                  <div className="flex-1">
                    <h3 className="font-bold tracking-tight">{rule.name}</h3>
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      {rule.trigger_type.replace(/_/g, " ")} · threshold: {rule.threshold_value} {rule.threshold_unit} · escalate to {rule.escalate_to_role}
                    </p>
                  </div>
                  <Badge variant="outline" className={cn("text-[10px] font-bold", rule.is_active ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-slate-500/10 text-slate-400 border-slate-500/20")}>
                    {rule.is_active ? "Active" : "Inactive"}
                  </Badge>
                </CardContent>
              </Card>
            ))}
        </TabsContent>
      </Tabs>

      {/* Resolve Dialog */}
      <Dialog open={!!resolveId} onOpenChange={(o) => !o && setResolveId(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Resolve Escalation</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-4">
            <Textarea placeholder="Resolution notes..." rows={4} value={resolveNotes} onChange={e => setResolveNotes(e.target.value)} />
            <Button onClick={handleResolve} className="w-full primary-gradient rounded-xl font-bold">Mark Resolved</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
