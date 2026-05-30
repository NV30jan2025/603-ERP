"use client";

import { useSession } from "@/components/auth-provider";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { hasPermission } from "@/lib/auth/permissions";
import { getEnterpriseAnalytics, getAttendanceTrends, getLeaveAnalytics, getApprovalAnalytics } from "@/app/actions/analytics";
import type { UserRole } from "@/types";
import {
  Users, ListTodo, CalendarOff, CalendarCheck, CheckCircle2, AlertTriangle,
  Megaphone, TrendingUp, TrendingDown, Activity, BarChart3, ArrowUpRight,
  Clock, Zap, PieChart,
} from "lucide-react";

function MetricCard({ title, value, subtitle, icon: Icon, trend, color, delay }: {
  title: string; value: string | number; subtitle: string; icon: React.ElementType;
  trend?: { value: string; positive: boolean }; color: string; delay?: string;
}) {
  return (
    <Card className={cn("glass-card premium-border card-hover group overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-both", delay)}>
      <CardContent className="p-6 relative">
        <div className={cn("absolute -top-8 -right-8 h-24 w-24 rounded-full blur-[50px] opacity-20 group-hover:opacity-40 transition-all", color)} />
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2">
            <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center shadow-lg", color)}>
              <Icon className="h-4 w-4 text-white" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/50">{title}</span>
          </div>
          <div className="space-y-1">
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-[1000] tracking-tighter">{value}</h3>
              {trend && (
                <Badge variant="outline" className={cn("text-[10px] font-bold py-0 h-5 px-1.5 rounded-md", trend.positive ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border-rose-500/20")}>
                  {trend.positive ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
                  {trend.value}
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground/60">{subtitle}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MiniBar({ data, maxVal }: { data: { label: string; value: number; color: string }[]; maxVal: number }) {
  return (
    <div className="space-y-3">
      {data.map((item) => (
        <div key={item.label} className="space-y-1.5">
          <div className="flex justify-between text-xs"><span className="text-muted-foreground/70 font-medium">{item.label}</span><span className="font-bold">{item.value}</span></div>
          <div className="h-2 bg-secondary/30 rounded-full overflow-hidden">
            <div className={cn("h-full rounded-full transition-all duration-1000", item.color)} style={{ width: `${maxVal > 0 ? (item.value / maxVal) * 100 : 0}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { data: session } = useSession();
  const role = (session?.user?.role ?? "employee") as UserRole;
  const [stats, setStats] = useState<any>(null);
  const [attendanceTrends, setAttendanceTrends] = useState<any[]>([]);
  const [leaveStats, setLeaveStats] = useState<any>(null);
  const [approvalStats, setApprovalStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [s, at, ls, as_] = await Promise.all([
          getEnterpriseAnalytics(),
          getAttendanceTrends(14),
          getLeaveAnalytics(),
          getApprovalAnalytics(),
        ]);
        setStats(s);
        setAttendanceTrends(at);
        setLeaveStats(ls);
        setApprovalStats(as_);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 max-w-[1600px] mx-auto pb-20">
        <Skeleton className="h-20 rounded-2xl" />
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-2xl" />)}</div>
      </div>
    );
  }

  const leaveTypes = leaveStats?.byType ? Object.entries(leaveStats.byType).map(([type, data]: [string, any]) => ({
    label: type.charAt(0).toUpperCase() + type.slice(1), value: data.total, color: "bg-gradient-to-r from-violet-500 to-purple-500",
  })) : [];
  const maxLeave = Math.max(...leaveTypes.map(l => l.value), 1);

  const workflowTypes = approvalStats?.byWorkflow ? Object.entries(approvalStats.byWorkflow).map(([type, data]: [string, any]) => ({
    label: type.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()), value: data.total, color: "bg-gradient-to-r from-cyan-500 to-blue-500",
  })) : [];
  const maxWorkflow = Math.max(...workflowTypes.map(w => w.value), 1);

  return (
    <div className="space-y-8 max-w-[1600px] mx-auto pb-20">
      {/* Header */}
      <div className="relative pt-4">
        <div className="absolute -top-20 -left-20 h-72 w-72 bg-cyan-500/10 rounded-full blur-[100px] animate-pulse" />
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-cyan-500/20 flex items-center justify-center border border-cyan-500/20">
              <BarChart3 className="h-5 w-5 text-cyan-400" />
            </div>
            <Badge variant="outline" className="bg-cyan-500/5 text-cyan-400 border-cyan-500/20 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">
              Enterprise Intelligence
            </Badge>
          </div>
          <h1 className="text-4xl md:text-5xl font-[1000] tracking-tighter">Analytics Hub</h1>
          <p className="text-muted-foreground/70 text-lg">Real-time operational intelligence across Workved Portal ecosystem</p>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Workforce" value={stats?.workforce?.totalEmployees ?? 0} subtitle="Total active employees" icon={Users} color="bg-gradient-to-br from-indigo-500 to-blue-600" delay="delay-0" />
        <MetricCard title="Active Tasks" value={stats?.tasks?.active ?? 0} subtitle={`${stats?.tasks?.completedThisMonth ?? 0} completed this month`} icon={ListTodo} color="bg-gradient-to-br from-amber-500 to-orange-500" delay="delay-100" />
        <MetricCard title="Attendance Today" value={stats?.attendance?.checkedInToday ?? 0} subtitle={`${stats?.attendance?.lateToday ?? 0} late · ${stats?.attendance?.absentToday ?? 0} absent`} icon={CalendarCheck} color="bg-gradient-to-br from-emerald-400 to-teal-500" delay="delay-200" />
        <MetricCard title="Pending Approvals" value={stats?.approvals?.pending ?? 0} subtitle="Awaiting action" icon={CheckCircle2} color="bg-gradient-to-br from-violet-500 to-purple-600" delay="delay-300" />
        <MetricCard title="Leave Requests" value={leaveStats?.totalRequests ?? 0} subtitle={`${leaveStats?.totalDaysRequested ?? 0} total days requested`} icon={CalendarOff} color="bg-gradient-to-br from-rose-500 to-pink-500" delay="delay-100" />
        <MetricCard title="Open Escalations" value={stats?.escalations?.open ?? 0} subtitle="Require attention" icon={AlertTriangle} color="bg-gradient-to-br from-red-500 to-rose-600" delay="delay-200" />
        <MetricCard title="Announcements" value={stats?.communications?.activeAnnouncements ?? 0} subtitle="Active broadcasts" icon={Megaphone} color="bg-gradient-to-br from-fuchsia-500 to-violet-600" delay="delay-300" />
        <MetricCard title="Avg. Approval Time" value={`${approvalStats?.avgProcessingHours ?? 0}h`} subtitle="Average processing time" icon={Clock} color="bg-gradient-to-br from-cyan-500 to-sky-600" delay="delay-100" />
      </div>

      {/* Detailed Analytics */}
      <div className="grid gap-8 lg:grid-cols-2">
        {/* Attendance Trend */}
        <Card className="glass-card premium-border overflow-hidden">
          <CardHeader className="border-b border-white/5 bg-white/5 p-6">
            <div className="flex items-center gap-3">
              <div className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
              <CardTitle className="text-sm font-black uppercase tracking-[0.1em]">Attendance Trend (14 Days)</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {attendanceTrends.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground/40">
                <Activity className="h-10 w-10 mx-auto mb-3 opacity-20" />
                <p className="font-bold">No attendance data yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {attendanceTrends.slice(-7).map((day) => (
                  <div key={day.date} className="flex items-center gap-3 py-2 px-3 rounded-xl hover:bg-white/5 transition-colors">
                    <span className="text-xs font-mono text-muted-foreground/50 w-20">{day.date.slice(5)}</span>
                    <div className="flex-1 flex gap-1 h-4">
                      {day.present > 0 && <div className="bg-emerald-500/80 rounded-sm h-full transition-all" style={{ width: `${(day.present / Math.max(day.total, 1)) * 100}%` }} title={`Present: ${day.present}`} />}
                      {day.late > 0 && <div className="bg-amber-500/80 rounded-sm h-full transition-all" style={{ width: `${(day.late / Math.max(day.total, 1)) * 100}%` }} title={`Late: ${day.late}`} />}
                      {day.half_day > 0 && <div className="bg-blue-500/80 rounded-sm h-full transition-all" style={{ width: `${(day.half_day / Math.max(day.total, 1)) * 100}%` }} title={`Half Day: ${day.half_day}`} />}
                    </div>
                    <span className="text-xs font-bold w-8 text-right">{day.total}</span>
                  </div>
                ))}
                <div className="flex gap-4 pt-4 text-[10px] font-bold text-muted-foreground/50 uppercase tracking-wider">
                  <span className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-sm bg-emerald-500" />Present</span>
                  <span className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-sm bg-amber-500" />Late</span>
                  <span className="flex items-center gap-1.5"><div className="h-2 w-2 rounded-sm bg-blue-500" />Half Day</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Leave Distribution */}
        <Card className="glass-card premium-border overflow-hidden">
          <CardHeader className="border-b border-white/5 bg-white/5 p-6">
            <CardTitle className="text-sm font-black uppercase tracking-[0.1em]">Leave Distribution ({new Date().getFullYear()})</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {leaveTypes.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground/40">
                <PieChart className="h-10 w-10 mx-auto mb-3 opacity-20" />
                <p className="font-bold">No leave data yet</p>
              </div>
            ) : <MiniBar data={leaveTypes} maxVal={maxLeave} />}
          </CardContent>
        </Card>

        {/* Approval Pipeline */}
        <Card className="glass-card premium-border overflow-hidden">
          <CardHeader className="border-b border-white/5 bg-white/5 p-6">
            <CardTitle className="text-sm font-black uppercase tracking-[0.1em]">Approval Pipeline (30 Days)</CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {workflowTypes.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground/40">
                <CheckCircle2 className="h-10 w-10 mx-auto mb-3 opacity-20" />
                <p className="font-bold">No approval data yet</p>
              </div>
            ) : <MiniBar data={workflowTypes} maxVal={maxWorkflow} />}
          </CardContent>
        </Card>

        {/* System Health */}
        <Card className="primary-gradient border-0 text-primary-foreground shadow-3xl shadow-primary/20 relative overflow-hidden group rounded-[2rem]">
          <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-150 group-hover:rotate-12 transition-all duration-1000">
            <Zap className="h-40 w-40" />
          </div>
          <CardContent className="p-10 relative z-10">
            <div className="flex flex-col gap-6">
              <div className="h-14 w-14 rounded-2xl bg-white/20 backdrop-blur-2xl flex items-center justify-center shadow-2xl border border-white/20">
                <Zap className="h-7 w-7 text-white fill-white animate-pulse" />
              </div>
              <div className="space-y-2">
                <h4 className="font-[1000] text-2xl tracking-tighter">Enterprise Insights</h4>
                <p className="text-white/80 font-medium text-sm leading-relaxed">
                  {stats?.workforce?.recentHires ?? 0} new hires this month · {stats?.tasks?.completedThisMonth ?? 0} tasks completed · {approvalStats?.totalRequests ?? 0} approval workflows processed
                </p>
              </div>
              <Badge className="bg-white/10 hover:bg-white/20 text-white border border-white/10 font-black text-[10px] uppercase tracking-widest px-4 py-2 rounded-full w-fit">
                Phase 5 · Enterprise Operations
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
