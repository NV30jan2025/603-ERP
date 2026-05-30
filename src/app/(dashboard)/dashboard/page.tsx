"use client";

import { useSession } from "@/components/auth-provider";
import {
  Building2,
  Briefcase,
  CalendarCheck,
  FileText,
  ListTodo,
  TrendingUp,
  UserCheck,
  Users,
  Activity,
  ArrowUpRight,
  Clock,
  ChevronRight,
  Zap,
  Globe,
  Sparkles,
  Shield,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ROLE_LABELS, type UserRole } from "@/types";
import { hasPermission } from "@/lib/auth/permissions";
import { getDashboardStats, getRecentActivity } from "@/app/actions/dashboard";
import { getSystemSettings, updateSystemSetting, getSecurityEvents } from "@/app/actions/system";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { 
  checkInAttendance, 
  checkOutAttendance, 
  updateAttendanceLocation 
} from "@/app/actions/attendance";
import { getLocations } from "@/app/actions/locations";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase/client";
import { TaskDialog } from "./tasks/task-dialog";
import { SubmitReportDialog } from "./reports/submit-report-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MapPin, Home } from "lucide-react";

// Stat card component with enhanced visuals
function StatCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  colorClass,
  delay,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ElementType;
  trend?: string;
  colorClass: string;
  delay: string;
}) {
  return (
    <Card 
      className={cn(
        "group glass-card card-hover premium-border overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-both",
        delay
      )}
    >
      <CardContent className="p-0">
        <div className="relative p-6">
          <div className={cn("absolute -top-10 -right-10 h-32 w-32 rounded-full blur-[60px] opacity-20 transition-all duration-500 group-hover:opacity-40 group-hover:scale-150", colorClass)} />
          
          <div className="flex items-start justify-between relative z-10">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center shadow-lg transition-transform group-hover:scale-110", colorClass)}>
                  <Icon className="h-4.5 w-4.5 text-white" />
                </div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">{title}</p>
              </div>
              
              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-4xl font-black tracking-tighter text-gradient">{value}</h3>
                  {trend && (
                    <Badge variant="outline" className="bg-success/10 text-success border-success/20 text-[10px] font-bold py-0 h-5 px-1.5 rounded-md">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      {trend}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground/80 font-medium">
                  {description}
                </p>
              </div>
            </div>
          </div>
          
          <div className="mt-6 h-1 w-full bg-secondary/30 rounded-full overflow-hidden">
            <div 
              className={cn("h-full rounded-full transition-all duration-1000 ease-out", colorClass)} 
              style={{ width: "70%" }} 
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Recent activity item with refined styling
function ActivityItem({
  action,
  description,
  time,
  type,
}: {
  action: string;
  description: string;
  time: string;
  type: "info" | "success" | "warning";
}) {
  const typeConfigs = {
    info: { icon: Activity, color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500/20" },
    success: { icon: UserCheck, color: "text-emerald-500", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
    warning: { icon: Zap, color: "text-amber-500", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  };

  const config = typeConfigs[type] || typeConfigs.info;
  const Icon = config.icon;

  return (
    <div className="group flex items-center gap-4 py-4 transition-all hover:bg-white/5 px-4 rounded-2xl mx-2">
      <div className={cn(
        "h-12 w-12 rounded-2xl border flex items-center justify-center flex-shrink-0 transition-all duration-500 group-hover:scale-110 group-hover:rotate-3 shadow-inner",
        config.bg,
        config.border
      )}>
        <Icon className={cn("h-5 w-5", config.color)} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <p className="text-sm font-bold tracking-tight">{action}</p>
          <span className="text-[10px] font-bold text-muted-foreground/50 flex items-center gap-1.5 uppercase">
            <Clock className="h-3 w-3" />
            {time}
          </span>
        </div>
        <p className="text-xs text-muted-foreground/70 font-medium line-clamp-1">{description}</p>
      </div>
      <div className="h-8 w-8 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-white/10">
        <ChevronRight className="h-4 w-4 text-primary" />
      </div>
    </div>
  );
}

// Quick action button with premium look
function QuickAction({
  title,
  icon: Icon,
  href,
  description,
}: {
  title: string;
  icon: React.ElementType;
  href: string;
  description: string;
}) {
  return (
    <a
      href={href}
      className="group relative flex items-center gap-4 rounded-3xl border border-white/5 bg-white/5 p-4 hover:bg-white/10 transition-all duration-500 card-hover overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      
      <div className="h-12 w-12 rounded-2xl bg-white/5 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all duration-500 shadow-inner group-hover:shadow-primary/20">
        <Icon className="h-6 w-6 text-primary group-hover:text-white transition-colors" />
      </div>
      <div className="flex-1 space-y-0.5 relative z-10">
        <span className="text-sm font-bold tracking-tight block">{title}</span>
        <span className="text-[10px] text-muted-foreground/60 font-medium uppercase tracking-wider">{description}</span>
      </div>
      <div className="h-8 w-8 rounded-full bg-white/5 flex items-center justify-center group-hover:bg-primary/10 transition-all relative z-10">
        <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>
    </a>
  );
}

function SystemControls() {
  const [settings, setSettings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const { data } = await getSystemSettings();
        setSettings(data);
      } catch (error) {
        console.error("Error fetching settings:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const handleToggle = async (key: string, currentValue: any) => {
    const newValue = { ...currentValue, enabled: !currentValue.enabled };
    try {
      await updateSystemSetting(key, newValue);
      setSettings(prev => prev.map(s => s.key === key ? { ...s, value: newValue } : s));
    } catch (error) {
      console.error("Error updating setting:", error);
    }
  };

  if (isLoading) return <Skeleton className="h-48 w-full rounded-3xl" />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <h3 className="text-xs font-black uppercase tracking-[0.3em] text-muted-foreground/40">
          System Control Panel
        </h3>
        <div className="h-[1px] flex-1 bg-white/5 ml-6" />
      </div>
      
      <div className="grid gap-4">
        {settings.map((setting) => (
          <div 
            key={setting.key}
            className="flex items-center justify-between p-4 rounded-[2rem] bg-white/5 border border-white/5 group hover:bg-white/10 transition-all duration-500"
          >
            <div className="flex items-center gap-4">
              <div className={cn(
                "h-10 w-10 rounded-2xl flex items-center justify-center transition-all duration-500",
                setting.value.enabled ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
              )}>
                <Zap className={cn("h-5 w-5", setting.value.enabled && "fill-emerald-500")} />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest">{setting.key.replace(/_/g, ' ')}</p>
                <p className="text-[10px] text-muted-foreground font-medium">{setting.description}</p>
              </div>
            </div>
            <Button
              size="sm"
              variant={setting.value.enabled ? "default" : "outline"}
              onClick={() => handleToggle(setting.key, setting.value)}
              className={cn(
                "rounded-full px-6 font-black text-[9px] uppercase tracking-widest h-8",
                setting.value.enabled ? "bg-emerald-500 hover:bg-emerald-600 text-white border-0" : "border-white/10 hover:bg-white/10"
              )}
            >
              {setting.value.enabled ? "Online" : "Offline"}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SecurityCenter() {
  const [events, setEvents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchEvents() {
      try {
        const data = await getSecurityEvents();
        setEvents(data);
      } catch (error) {
        console.error("Error fetching security events:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchEvents();
  }, []);

  if (isLoading) return <Skeleton className="h-48 w-full rounded-3xl" />;

  const criticalEvents = events.filter(e => e.severity === 'critical' || e.severity === 'high');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <h3 className="text-xs font-black uppercase tracking-[0.3em] text-rose-500/60">
          Security Intelligence
        </h3>
        {criticalEvents.length > 0 && (
          <Badge className="bg-rose-500 text-white rounded-full text-[9px] font-black animate-pulse">
            {criticalEvents.length} ALERTS
          </Badge>
        )}
      </div>
      
      <div className="space-y-3">
        {events.slice(0, 5).map((event) => (
          <div 
            key={event.id}
            className={cn(
              "p-4 rounded-3xl border transition-all duration-300",
              event.severity === 'critical' ? "bg-rose-500/10 border-rose-500/20" : 
              event.severity === 'high' ? "bg-orange-500/10 border-orange-500/20" :
              "bg-white/5 border-white/5"
            )}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "h-8 w-8 rounded-xl flex items-center justify-center",
                  event.severity === 'critical' ? "bg-rose-500/20 text-rose-500" : 
                  event.severity === 'high' ? "bg-orange-500/20 text-orange-500" :
                  "bg-blue-500/10 text-blue-500"
                )}>
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-tight leading-tight">{event.description}</p>
                  <p className="text-[9px] text-muted-foreground mt-0.5">{format(new Date(event.created_at), "MMM dd, hh:mm a")}</p>
                </div>
              </div>
              <Badge variant="outline" className="text-[8px] font-black uppercase rounded-full border-white/10">
                {event.event_type}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function QuickActionBar({ 
  stats, 
  role, 
  onRefresh 
}: { 
  stats: any; 
  role: UserRole; 
  onRefresh: () => void 
}) {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState(false);
  const [showLocationDialog, setShowLocationDialog] = useState(false);
  const [showEODDialog, setShowEODDialog] = useState(false);
  const [eodMessage, setEODMessage] = useState("");
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  
  const todayLog = stats?.todayAttendance;
  const hasCheckedIn = !!todayLog?.check_in;
  const hasCheckedOut = !!todayLog?.check_out;

  useEffect(() => {
    if (showLocationDialog) {
      getLocations().then(setLocations);
    }
  }, [showLocationDialog]);

  useEffect(() => {
    if (todayLog?.location_id && !selectedLocation) {
      setSelectedLocation(todayLog.location_id);
    }
  }, [todayLog]);

  const handleAttendance = async () => {
    if (!hasCheckedIn) {
      setShowLocationDialog(true);
      return;
    }
    
    if (!hasCheckedOut) {
      setShowEODDialog(true);
      return;
    }
  };

  const confirmCheckOut = async () => {
    setIsProcessing(true);
    try {
      await checkOutAttendance({ eodMessage });
      toast.success("Check-out successful! End of Day report filed.");
      setShowEODDialog(false);
      setEODMessage("");
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || "Check-out failed");
    } finally {
      setIsProcessing(false);
    }
  };

  const confirmCheckIn = async () => {
    if (!selectedLocation) {
      toast.error("Please select a location");
      return;
    }

    setIsProcessing(true);
    try {
      if (hasCheckedIn) {
        await updateAttendanceLocation(selectedLocation);
        toast.success("Workspace location updated successfully.");
      } else {
        await checkInAttendance({ location_id: selectedLocation });
        toast.success("Check-in successful! Have a great day.");
      }
      setShowLocationDialog(false);
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || "Attendance operation failed");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-700">
      <Button 
        onClick={handleAttendance}
        disabled={isProcessing || (hasCheckedIn && hasCheckedOut)}
        size="lg" 
        className={cn(
          "h-12 px-6 rounded-2xl gap-2 font-black text-[11px] uppercase tracking-wider transition-all active:scale-95 shadow-lg",
          !hasCheckedIn ? "primary-gradient shadow-primary/30" : 
          !hasCheckedOut ? "bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20" : 
          "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 shadow-none cursor-default"
        )}
      >
        <CalendarCheck className="h-4 w-4" />
        {!hasCheckedIn ? "Check-in Now" : !hasCheckedOut ? "Check-out Now" : "Duty Complete"}
      </Button>

      {hasCheckedIn && !hasCheckedOut && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setShowLocationDialog(true)}
          className="h-12 w-12 rounded-2xl border border-white/5 bg-white/5 hover:bg-white/10 active:scale-95 transition-all"
          title="Change/Set Workspace"
        >
          <MapPin className="h-4 w-4 text-primary" />
        </Button>
      )}

      {/* Location Selection Dialog */}
      <Dialog open={showLocationDialog} onOpenChange={setShowLocationDialog}>
        <DialogContent className="sm:max-w-[425px] rounded-[2rem] glass-card premium-border p-0 overflow-hidden">
          <div className="p-8 space-y-6">
            <DialogHeader>
              <div className="h-12 w-12 rounded-2xl bg-primary/20 flex items-center justify-center mb-4">
                <MapPin className="h-6 w-6 text-primary" />
              </div>
              <DialogTitle className="text-2xl font-black uppercase tracking-tight">
                {hasCheckedIn ? "Update Workspace" : "Select Workspace"}
              </DialogTitle>
              <DialogDescription className="font-medium">
                {hasCheckedIn 
                  ? "You are currently on duty. Update your operational base if needed."
                  : "Identify your current operational base to proceed with check-in."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="h-14 rounded-2xl border-input/60 bg-secondary/30 dark:border-white/10 dark:bg-white/5 px-4 font-bold">
                  <SelectValue placeholder="Identify your hub..." />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border border-border/50 bg-popover text-popover-foreground backdrop-blur-xl dark:bg-black/90 dark:border-white/10">
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id} className="rounded-xl py-3 font-bold">
                      <div className="flex items-center gap-2">
                        {loc.name.toLowerCase().includes('home') ? <Home className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                        {loc.name}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button 
                onClick={confirmCheckIn} 
                disabled={isProcessing || !selectedLocation}
                className="w-full h-14 rounded-2xl primary-gradient font-black uppercase tracking-widest"
              >
                {isProcessing ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  hasCheckedIn ? "Update Workspace" : "Confirm & Check-in"
                )}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* EOD Report Dialog */}
      <Dialog open={showEODDialog} onOpenChange={setShowEODDialog}>
        <DialogContent className="sm:max-w-[425px] rounded-[2rem] glass-card premium-border p-0 overflow-hidden">
          <div className="p-8 space-y-6">
            <DialogHeader>
              <div className="h-12 w-12 rounded-2xl bg-amber-500/20 flex items-center justify-center mb-4">
                <FileText className="h-6 w-6 text-amber-500" />
              </div>
              <DialogTitle className="text-2xl font-black uppercase tracking-tight">End of Day Report</DialogTitle>
              <DialogDescription className="font-medium text-xs">
                Summarize your progress for today. This will be automatically added to your tasks and EOD logs.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/50 px-1">
                Work Summary
              </label>
              <textarea
                value={eodMessage}
                onChange={(e) => setEODMessage(e.target.value)}
                placeholder="What did you accomplish today? Any pending work?"
                className="w-full min-h-[120px] rounded-2xl border border-white/10 bg-white/5 p-4 text-sm font-medium focus:ring-primary/20 transition-all resize-none outline-none focus:border-primary/50"
              />
            </div>

            <DialogFooter className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                variant="ghost"
                onClick={() => confirmCheckOut()}
                className="w-full h-14 rounded-2xl text-muted-foreground hover:text-foreground font-bold"
              >
                Skip
              </Button>
              <Button
                onClick={confirmCheckOut}
                disabled={isProcessing || !eodMessage.trim()}
                className="w-full h-14 rounded-2xl primary-gradient font-black uppercase tracking-widest shadow-xl shadow-primary/20"
              >
                {isProcessing ? <Loader2 className="h-5 w-5 animate-spin" /> : "Complete Day"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {hasPermission(role, "tasks:create") && (
        <TaskDialog
          onSuccess={onRefresh}
          trigger={
            <Button 
              variant="outline" 
              size="lg" 
              className="h-12 px-6 rounded-2xl gap-2 font-black text-[11px] uppercase tracking-wider glass border-white/10 hover:bg-white/5 active:scale-95 shadow-lg"
            >
              <ListTodo className="h-4 w-4 text-primary" />
              Add Task
            </Button>
          }
        />
      )}

      {hasPermission(role, "reports:create") && (
        <SubmitReportDialog
          onSuccess={onRefresh}
          trigger={
            <Button 
              variant="outline" 
              size="lg" 
              className="h-12 px-6 rounded-2xl gap-2 font-black text-[11px] uppercase tracking-wider glass border-white/10 hover:bg-white/5 active:scale-95 shadow-lg"
            >
              <FileText className="h-4 w-4 text-indigo-400" />
              Submit Report
            </Button>
          }
        />
      )}
    </div>
  );
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<any>(null);
  const [activity, setActivity] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const role = (session?.user?.role ?? "employee") as UserRole;
  const greeting = getGreeting();

  async function fetchData() {
    setIsLoading(true);
    try {
      const [statsData, activityData] = await Promise.all([
        getDashboardStats(),
        getRecentActivity(5),
      ]);
      setStats(statsData);
      setActivity(activityData);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    fetchData();

    // Debounce: prevent rapid-fire refetches from concurrent WAL events
    let timer: ReturnType<typeof setTimeout> | null = null;
    const debouncedFetch = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => fetchData(), 300);
    };

    // Subscribe to all key operational tables for live dashboard
    const channel = supabase
      .channel("dashboard-realtime-stats")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks" },
        debouncedFetch
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "attendance_logs" },
        debouncedFetch
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        debouncedFetch
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "escalation_incidents" },
        debouncedFetch
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "reports" },
        debouncedFetch
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "workflow_requests" },
        debouncedFetch
      )
      .subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div className="space-y-12 max-w-[1600px] mx-auto pb-20 px-4 sm:px-6">
      {/* Premium Hero Header */}
      <div className="relative pt-8 pb-4">
        <div className="absolute -top-24 -left-24 h-96 w-96 bg-primary/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute top-12 -right-12 h-64 w-64 bg-secondary/10 rounded-full blur-[100px] animate-pulse delay-1000" />
        
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-4 max-w-3xl">
            <div className="flex items-center gap-3 animate-in fade-in slide-in-from-left-4 duration-700">
              <div className="h-10 w-10 rounded-2xl bg-primary/20 backdrop-blur-xl flex items-center justify-center border border-primary/20 shadow-xl shadow-primary/10">
                <Globe className="h-5 w-5 text-primary animate-spin-slow" />
              </div>
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] backdrop-blur-sm">
                System Control Center
              </Badge>
            </div>
            
            <div className="space-y-2 animate-in fade-in slide-in-from-left-6 duration-700 delay-100">
              <h1 className="text-5xl md:text-7xl font-[1000] tracking-tighter text-gradient leading-tight">
                {greeting}, <span className="text-foreground">{session?.user?.name?.split(" ")[0] ?? "Partner"}</span>
              </h1>
              <p className="text-muted-foreground/80 text-lg md:text-xl font-medium leading-relaxed max-w-2xl">
                {role === "client" 
                  ? "Welcome to your premium partner portal. Access your billing history and manage invoices."
                  : role === "employee"
                  ? "Your operational dashboard is live. Track your tasks, attendance, and performance metrics."
                  : "Workved ERP Portal. Manage your global workforce, operations, and intelligence."}
              </p>
            </div>
          </div>

          <div className="shrink-0 animate-in fade-in slide-in-from-right-8 duration-1000 delay-300">
            <QuickActionBar 
              stats={stats} 
              role={role} 
              onRefresh={fetchData} 
            />
          </div>
        </div>
      </div>

      {/* Enhanced Stats Grid */}
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        {role === "client" ? (
          <>
            <StatCard
              title="Total Payments"
              value={isLoading ? "..." : stats?.totalPayments?.toString() || "0"}
              description="Historical transaction count"
              icon={TrendingUp}
              colorClass="bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500"
              delay="delay-0"
            />
            <StatCard
              title="Pending Invoices"
              value={isLoading ? "..." : stats?.pendingInvoices?.toString() || "0"}
              description="Awaiting your settlement"
              icon={FileText}
              colorClass="bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500"
              delay="delay-100"
            />
            <StatCard
              title="Total Invoices"
              value={isLoading ? "..." : stats?.totalInvoices?.toString() || "0"}
              description="All billed services"
              icon={Briefcase}
              colorClass="bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-600"
              delay="delay-200"
            />
            <StatCard
              title="Uploaded Receipts"
              value={isLoading ? "..." : stats?.uploadedReceipts?.toString() || "0"}
              description="Proof of payment filed"
              icon={UserCheck}
              colorClass="bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500"
              delay="delay-300"
            />
          </>
        ) : role === "employee" ? (
          <>
            <StatCard
              title="My Active Tasks"
              value={isLoading ? "..." : stats?.tasks?.toString() || "0"}
              description="Pending your attention"
              icon={ListTodo}
              trend={stats?.overdueTasks > 0 ? `${stats.overdueTasks} Overdue` : undefined}
              colorClass="bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500"
              delay="delay-0"
            />
            <StatCard
              title="Attendance Status"
              value={isLoading ? "..." : stats?.todayAttendance?.status?.replace('_', ' ') || "Absent"}
              description={stats?.todayAttendance?.check_in ? `In at ${format(new Date(stats.todayAttendance.check_in), "hh:mm a")}` : "Not checked in today"}
              icon={CalendarCheck}
              colorClass={stats?.todayAttendance?.check_in ? "bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500" : "bg-gradient-to-br from-slate-500 via-slate-600 to-slate-700"}
              delay="delay-100"
            />
            <StatCard
              title="Pending Leaves"
              value={isLoading ? "..." : stats?.pendingLeaves?.toString() || "0"}
              description="Awaiting approval"
              icon={Briefcase}
              colorClass="bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-600"
              delay="delay-200"
            />
            <StatCard
              title="My Submissions"
              value={isLoading ? "..." : stats?.pendingReports?.toString() || "0"}
              description="Reports under review"
              icon={FileText}
              colorClass="bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500"
              delay="delay-300"
            />
          </>
        ) : (
          <>
            {hasPermission(role, "employees:read") && (
              <StatCard
                title="Total Workforce"
                value={isLoading ? "..." : stats?.employees?.toString() || "0"}
                description="Across active locations"
                icon={UserCheck}
                trend={stats?.lateToday > 0 ? `${stats.lateToday} Late Today` : undefined}
                colorClass="bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500"
                delay="delay-0"
              />
            )}
            {(role === "hr" || role === "manager" || role === "main_admin") && (
              <StatCard
                title="Pending Approvals"
                value={isLoading ? "..." : stats?.pendingApprovals?.toString() || "0"}
                description="Requests needing action"
                icon={Shield}
                colorClass="bg-gradient-to-br from-fuchsia-500 via-purple-600 to-indigo-600"
                delay="delay-100"
              />
            )}
            {hasPermission(role, "tasks:read") && (
              <StatCard
                title="Active Backlog"
                value={isLoading ? "..." : stats?.tasks?.toString() || "0"}
                description="Total organization tasks"
                icon={ListTodo}
                trend={stats?.overdueTasks > 0 ? `${stats.overdueTasks} Overdue` : undefined}
                colorClass="bg-gradient-to-br from-indigo-500 via-blue-600 to-cyan-500"
                delay="delay-200"
              />
            )}
            {hasPermission(role, "reports:read") && (
              <StatCard
                title="Notification Center"
                value={isLoading ? "..." : stats?.pendingReports?.toString() || "0"}
                description="Reports pending review"
                icon={FileText}
                colorClass="bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500"
                delay="delay-300"
              />
            )}
          </>
        )}
      </div>

      {role !== "client" && (
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="glass-card premium-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold uppercase tracking-wider">Overdue Tasks</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-black text-rose-500">{isLoading ? "..." : stats?.overdueTasks ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">Require immediate follow-up</p>
            </CardContent>
          </Card>
          <Card className="glass-card premium-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold uppercase tracking-wider">Pending Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-black text-indigo-500">{isLoading ? "..." : stats?.pendingReports ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">Awaiting review</p>
            </CardContent>
          </Card>
          <Card className="glass-card premium-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold uppercase tracking-wider">Late Attendance Today</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-black text-amber-500">{isLoading ? "..." : stats?.lateToday ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">Operational attendance alerts</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        {/* Recent Activity Card */}
        <Card className="lg:col-span-8 glass-card premium-border overflow-hidden group/list animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-400">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 p-8 border-b border-white/5 bg-white/5">
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                <CardTitle className="text-xl font-black tracking-tight uppercase tracking-[0.1em]">
                  {role === "client" ? "Your Transaction History" : "Live Ecosystem Pulse"}
                </CardTitle>
              </div>
              <CardDescription className="text-sm font-medium text-muted-foreground/60">
                {role === "client" ? "Real-time updates on your payments and invoices" : "Real-time updates across your Workved Spaces infrastructure"}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-1">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex items-start gap-4 p-6">
                    <Skeleton className="h-14 w-14 rounded-2xl" />
                    <div className="flex-1 space-y-3 pt-2">
                      <Skeleton className="h-6 w-1/3 rounded-xl" />
                      <Skeleton className="h-4 w-1/2 rounded-lg" />
                    </div>
                  </div>
                ))
              ) : activity.length > 0 ? (
                activity.map((item, index) => (
                  <div key={item.id} className={cn(
                    "animate-in fade-in slide-in-from-right-4 duration-500 fill-mode-both",
                    `delay-${(index + 1) * 100}`
                  )}>
                    <ActivityItem
                      action={item.action}
                      description={item.description}
                      time={item.time}
                      type={item.type}
                    />
                    {index < activity.length - 1 && <div className="mx-8 h-[1px] bg-white/5" />}
                  </div>
                ))
              ) : (
                <div className="py-24 text-center">
                  <div className="h-24 w-24 rounded-[2rem] bg-white/5 flex items-center justify-center mx-auto mb-8 rotate-12 group-hover/list:rotate-0 transition-all duration-700 shadow-inner">
                    <Activity className="h-10 w-10 text-muted-foreground/10" />
                  </div>
                  <p className="text-xl font-black text-muted-foreground/20 tracking-tight">
                    {role === "client" ? "No recent transactions found." : "Optimal System Performance Detected."}
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Sidebar Column */}
        <div className="lg:col-span-4 space-y-8 animate-in fade-in slide-in-from-right-8 duration-1000 delay-500">
          <div className="space-y-6">
            <div className="flex items-center justify-between px-2">
              <h3 className="text-xs font-black uppercase tracking-[0.3em] text-muted-foreground/40">
                {role === "client" ? "Financial Portal" : "Operations"}
              </h3>
              <div className="h-[1px] flex-1 bg-white/5 ml-6" />
            </div>
            
            <div className="grid gap-4">
              {role === "client" ? (
                <>
                  <QuickAction title="View Payments" description="History & Status" icon={TrendingUp} href="/dashboard/payments" />
                  <QuickAction title="Invoices" description="Billing Details" icon={FileText} href="/dashboard/invoices" />
                  <QuickAction title="Settings" description="Profile & Security" icon={Sparkles} href="/dashboard/settings" />
                </>
              ) : (
                <>
                  {hasPermission(role, "users:create") && (
                    <QuickAction title="Onboard User" description="Access Provisioning" icon={Users} href="/dashboard/users" />
                  )}
                  {hasPermission(role, "locations:create") && (
                    <QuickAction title="Expand Network" description="Register New Hub" icon={Building2} href="/dashboard/locations" />
                  )}
                  {hasPermission(role, "reports:create") && (
                    <QuickAction title="Analytics" description="Export Intelligence" icon={FileText} href="/dashboard/reports" />
                  )}
                  {hasPermission(role, "attendance:create") && (
                    <QuickAction title="Workforce" description="Manage Presence" icon={CalendarCheck} href="/dashboard/attendance" />
                  )}
                </>
              )}
            </div>
            
            {role === "main_admin" && (
              <>
                <SystemControls />
                <SecurityCenter />
              </>
            )}
          </div>

          <Card className="primary-gradient border-0 text-primary-foreground shadow-3xl shadow-primary/20 relative overflow-hidden group rounded-[2.5rem]">
            <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-150 group-hover:rotate-12 transition-all duration-1000">
              <Zap className="h-40 w-40" />
            </div>
            
            <CardContent className="p-10 relative z-10">
              <div className="flex flex-col gap-8">
                <div className="h-16 w-16 rounded-2xl bg-white/20 backdrop-blur-2xl flex items-center justify-center shadow-2xl border border-white/20">
                  <Zap className="h-8 w-8 text-white fill-white animate-pulse" />
                </div>
                
                <div className="space-y-2">
                  <h4 className="font-[1000] text-3xl tracking-tighter leading-none">
                    {role === "client" ? "Secure Access" : "All Systems Green"}
                  </h4>
                  <p className="text-white/80 font-medium leading-relaxed text-sm">
                    {role === "client" 
                      ? "Your financial data is encrypted and protected with industry-standard protocols."
                      : "Core services are performing at 99.9% uptime across all regions."}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
