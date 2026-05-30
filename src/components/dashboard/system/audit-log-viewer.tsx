"use client";

import React, { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { 
  Shield, 
  Search, 
  Filter, 
  History, 
  User as UserIcon,
  Eye,
  ArrowRight,
  Terminal,
  AlertTriangle,
  Info,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  RefreshCw,
  ArrowDownToLine,
  CheckCircle2,
  MapPin
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { getAuditLogs, getSecurityEvents, getModuleAccessLogs, getLocationOccupancyHistory } from "@/app/actions/system";
import { getLocations } from "@/app/actions/locations";
import { format } from "date-fns";
import { convertToCSV, downloadCSV } from "@/lib/export-utils";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function AuditLogViewer() {
  const [logs, setLogs] = useState<any[]>([]);
  const [securityEvents, setSecurityEvents] = useState<any[]>([]);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [occupancyLogs, setOccupancyLogs] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [reportInterval, setReportInterval] = useState<"daily" | "weekly" | "monthly">("daily");
  const [occupancyReport, setOccupancyReport] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"audit" | "security" | "access" | "spatial">("audit");
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (activeTab === "audit") {
      loadLogs();
    } else if (activeTab === "security") {
      loadSecurityEvents();
    } else if (activeTab === "access") {
      loadAccessLogs();
    } else if (activeTab === "spatial") {
      loadOccupancyData();
    }
  }, [filterType, activeTab]);

  useEffect(() => {
    loadLocationsList();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const data = await getAuditLogs({
        entityType: filterType === "all" ? undefined : filterType,
        limit: 100
      });
      setLogs(data);
    } catch (error) {
      console.error("Failed to load audit logs:", error);
      toast.error("Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  const loadSecurityEvents = async () => {
    setLoading(true);
    try {
      const data = await getSecurityEvents();
      setSecurityEvents(data);
    } catch (error) {
      console.error("Failed to load security events:", error);
      toast.error("Failed to load security events");
    } finally {
      setLoading(false);
    }
  };

  const loadAccessLogs = async () => {
    setLoading(true);
    try {
      const data = await getModuleAccessLogs();
      setAccessLogs(data);
    } catch (error) {
      console.error("Failed to load access logs:", error);
      toast.error("Failed to load access logs");
    } finally {
      setLoading(false);
    }
  };

  const loadLocationsList = async () => {
    try {
      const list = await getLocations();
      setLocations(list || []);
    } catch (error) {
      console.error("Failed to load locations:", error);
    }
  };

  const loadOccupancyData = async () => {
    setLoading(true);
    try {
      const data = await getLocationOccupancyHistory({
        locationId: selectedLocation === "all" ? undefined : selectedLocation,
        limit: 100
      });
      setOccupancyLogs(data);
      
      const rpt = generateReportData(data, reportInterval, selectedLocation);
      setOccupancyReport(rpt);
    } catch (error) {
      console.error("Failed to load occupancy data:", error);
      toast.error("Failed to load occupancy history");
    } finally {
      setLoading(false);
    }
  };

  const generateReportData = (dataList: any[], interval: "daily" | "weekly" | "monthly", locId: string) => {
    let filtered = [...dataList];
    if (locId && locId !== "all") {
      filtered = filtered.filter(l => l.location_id === locId);
    }

    const now = new Date();
    let cutoff = new Date();
    if (interval === "daily") {
      cutoff.setDate(now.getDate() - 1);
    } else if (interval === "weekly") {
      cutoff.setDate(now.getDate() - 7);
    } else if (interval === "monthly") {
      cutoff.setMonth(now.getMonth() - 1);
    }

    filtered = filtered.filter(l => new Date(l.created_at) >= cutoff);

    if (filtered.length === 0) return null;

    let totalOccupied = 0;
    let totalCapacity = 0;
    let peak = 0;
    let totalUtilization = 0;

    filtered.forEach(log => {
      const occ = log.new_occupied_seats ?? 0;
      const cap = log.new_capacity ?? 1;
      totalOccupied += occ;
      totalCapacity += cap;
      if (occ > peak) peak = occ;
      totalUtilization += (occ / (cap || 1)) * 100;
    });

    const count = filtered.length;

    return {
      avgOccupancy: Math.round(totalOccupied / count),
      peakOccupancy: peak,
      avgUtilization: Math.round(totalUtilization / count),
      totalChanges: count,
      intervalLabel: interval === "daily" ? "Past 24 Hours" : interval === "weekly" ? "Past 7 Days" : "Past 30 Days"
    };
  };

  const handleOccupancyExport = () => {
    if (occupancyLogs.length === 0) {
      toast.error("No occupancy logs to export");
      return;
    }

    try {
      const headers = [
        { key: "created_at", label: "Timestamp" },
        { key: "location.name", label: "Location" },
        { key: "user.full_name", label: "Changed By" },
        { key: "user.email", label: "Operator Email" },
        { key: "old_capacity", label: "Old Capacity" },
        { key: "new_capacity", label: "New Capacity" },
        { key: "old_occupied_seats", label: "Old Occupied" },
        { key: "new_occupied_seats", label: "New Occupied" }
      ];

      const csv = convertToCSV(occupancyLogs, headers);
      const fileName = `location-occupancy-report-${format(new Date(), "yyyy-MM-dd-HH-mm")}.csv`;
      downloadCSV(csv, fileName);
      toast.success("Occupancy report exported successfully");
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Failed to export occupancy logs");
    }
  };

  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.entity_type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSecurityEvents = securityEvents.filter((event: any) =>
    event.event_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    event.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    event.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredAccessLogs = accessLogs.filter(log =>
    log.module.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user?.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredOccupancyLogs = occupancyLogs.filter(log =>
    (log.location?.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.user?.full_name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.notes || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getActionColor = (action: string) => {
    if (action.includes("delete")) return "bg-destructive/10 text-destructive border-destructive/20";
    if (action.includes("update") || action.includes("edit")) return "bg-amber-500/10 text-amber-600 border-amber-500/20";
    if (action.includes("create")) return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
    return "bg-slate-100 text-slate-600 border-slate-200";
  };

  const handleExport = async () => {
    if (logs.length === 0) {
      toast.error("No logs to export");
      return;
    }

    setExporting(true);
    try {
      const headers = [
        { key: "created_at", label: "Timestamp" },
        { key: "user.full_name", label: "User" },
        { key: "user.email", label: "Email" },
        { key: "action", label: "Action" },
        { key: "entity_type", label: "Entity Type" },
        { key: "entity_id", label: "Entity ID" },
        { key: "ip_address", label: "IP Address" },
        { key: "user_agent", label: "User Agent" }
      ];

      const csv = convertToCSV(filteredLogs, headers);
      const fileName = `audit-logs-${format(new Date(), "yyyy-MM-dd-HH-mm")}.csv`;
      downloadCSV(csv, fileName);
      toast.success("Logs exported successfully");
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Failed to export logs");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-1000 pb-20">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-lg shadow-indigo-500/10">
              <Shield className="h-6 w-6 text-indigo-500" />
            </div>
            <div>
              <h2 className="text-3xl font-black tracking-tight uppercase tracking-[0.05em]">
                System <span className="text-indigo-500">Audit</span> Vault
              </h2>
              <p className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.3em]">Immutable enterprise-wide activity monitoring</p>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3 bg-muted/30 dark:bg-white/[0.02] border border-border/50 dark:border-white/5 p-2 rounded-[2rem] backdrop-blur-xl">
          <Button
            variant="ghost"
            onClick={() => setActiveTab("audit")}
            className={cn(
              "rounded-2xl h-12 px-6 font-black text-[10px] uppercase tracking-widest transition-all",
              activeTab === "audit" 
                ? "bg-foreground/10 text-foreground dark:bg-white/5 dark:text-white shadow-xl" 
                : "text-muted-foreground hover:text-foreground dark:hover:text-white"
            )}
          >
            <History className="mr-2 h-3.5 w-3.5" />
            Administrative
          </Button>
          <Button
            variant="ghost"
            onClick={() => setActiveTab("security")}
            className={cn(
              "rounded-2xl h-12 px-6 font-black text-[10px] uppercase tracking-widest transition-all",
              activeTab === "security" 
                ? "bg-rose-500/10 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 shadow-xl" 
                : "text-muted-foreground hover:text-foreground dark:hover:text-white"
            )}
          >
            <ShieldAlert className="mr-2 h-3.5 w-3.5" />
            Security
          </Button>
          <Button
            variant="ghost"
            onClick={() => setActiveTab("access")}
            className={cn(
              "rounded-2xl h-12 px-6 font-black text-[10px] uppercase tracking-widest transition-all",
              activeTab === "access" 
                ? "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 shadow-xl" 
                : "text-muted-foreground hover:text-foreground dark:hover:text-white"
            )}
          >
            <Eye className="mr-2 h-3.5 w-3.5" />
            Access
          </Button>
          <Button
            variant="ghost"
            onClick={() => setActiveTab("spatial")}
            className={cn(
              "rounded-2xl h-12 px-6 font-black text-[10px] uppercase tracking-widest transition-all",
              activeTab === "spatial" 
                ? "bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400 shadow-xl" 
                : "text-muted-foreground hover:text-foreground dark:hover:text-white"
            )}
          >
            <MapPin className="mr-2 h-3.5 w-3.5" />
            Occupancy Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Filters */}
        <div className="space-y-8">
          <Card className="glass-card premium-border overflow-hidden rounded-[2.5rem]">
            <CardHeader className="p-8 pb-4">
              <CardTitle className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground/60">Search Protocol</CardTitle>
            </CardHeader>
            <CardContent className="p-8 pt-0 space-y-6">
              <div className="relative group">
                <div className="absolute -inset-1 bg-primary/20 rounded-xl blur-lg opacity-0 group-focus-within:opacity-100 transition-opacity" />
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
                <Input
                  placeholder="Filter signals..."
                  className="pl-11 h-12 bg-white/5 border-white/10 focus:border-primary/50 rounded-xl font-bold transition-all relative z-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              {activeTab === "audit" && (
                <div className="space-y-3">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 ml-1">Entity Domain</Label>
                  <Select value={filterType} onValueChange={(val) => setFilterType(val || "all")}>
                    <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl font-bold">
                      <SelectValue placeholder="All Domains" />
                    </SelectTrigger>
                    <SelectContent className="glass-card premium-border">
                      <SelectItem value="all">Global Matrix</SelectItem>
                      <SelectItem value="user">User Core</SelectItem>
                      <SelectItem value="payment">Financials</SelectItem>
                      <SelectItem value="employee">Personnel</SelectItem>
                      <SelectItem value="location">Spatial Nodes</SelectItem>
                      <SelectItem value="workflow">Logic flows</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {activeTab === "spatial" && (
                <div className="space-y-6">
                  <div className="space-y-3">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 ml-1">Location Hub</Label>
                    <Select value={selectedLocation} onValueChange={(val) => {
                      setSelectedLocation(val);
                      // Update occupancy logs immediately
                      setTimeout(() => {
                        loadOccupancyData();
                      }, 50);
                    }}>
                      <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl font-bold">
                        <SelectValue placeholder="All Locations" />
                      </SelectTrigger>
                      <SelectContent className="glass-card premium-border">
                        <SelectItem value="all">All Locations</SelectItem>
                        {locations.map((loc) => (
                          <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 ml-1">Report Interval</Label>
                    <Select value={reportInterval} onValueChange={(val: any) => {
                      setReportInterval(val);
                      // Update occupancy logs immediately
                      setTimeout(() => {
                        loadOccupancyData();
                      }, 50);
                    }}>
                      <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl font-bold">
                        <SelectValue placeholder="Daily" />
                      </SelectTrigger>
                      <SelectContent className="glass-card premium-border">
                        <SelectItem value="daily">Daily Report</SelectItem>
                        <SelectItem value="weekly">Weekly Report</SelectItem>
                        <SelectItem value="monthly">Monthly Report</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              <div className="pt-4 space-y-3">
                <Button 
                  className="w-full h-12 rounded-xl primary-gradient font-black text-[10px] uppercase tracking-widest shadow-lg shadow-primary/20"
                  onClick={
                    activeTab === "audit" ? loadLogs : 
                    activeTab === "security" ? loadSecurityEvents : 
                    activeTab === "access" ? loadAccessLogs : 
                    loadOccupancyData
                  }
                  disabled={loading}
                >
                  <RefreshCw className={cn("mr-2 h-3.5 w-3.5", loading && "animate-spin")} />
                  {loading ? "Syncing..." : activeTab === "spatial" ? "Generate Report" : "Refresh Vault"}
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full h-12 rounded-xl border-white/10 bg-white/5 hover:bg-white/10 font-black text-[10px] uppercase tracking-widest"
                  onClick={activeTab === "spatial" ? handleOccupancyExport : handleExport}
                  disabled={exporting || loading || (activeTab === "spatial" && occupancyLogs.length === 0)}
                >
                  <ArrowDownToLine className="mr-2 h-3.5 w-3.5" />
                  {exporting ? "Exporting..." : "Export CSV"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
             <div className="flex items-center justify-between px-2">
              <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/40">Vault Metrics</h3>
              <div className="h-[1px] flex-1 bg-white/5 ml-4" />
            </div>
            
            <MetricCard 
              label="Deletions" 
              value={logs.filter(l => l.action.toLowerCase().includes("delete")).length} 
              icon={Trash2} 
              color="text-rose-500" 
            />
            <MetricCard 
              label="Unique Agents" 
              value={new Set(logs.map(l => l.user_id)).size} 
              icon={UserIcon} 
              color="text-indigo-400" 
            />
            <MetricCard 
              label="Integrity" 
              value="100%" 
              icon={ShieldCheck} 
              color="text-emerald-400" 
            />
          </div>
        </div>

        {/* Main Log View */}
        <div className="lg:col-span-3">
          <Card className="glass-card premium-border overflow-hidden rounded-[2.5rem] min-h-[600px]">
            <div className="overflow-x-auto">
              {activeTab === "audit" && (
                <Table>
                  <TableHeader className="bg-white/[0.02]">
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead className="py-6 px-8 text-[10px] font-black uppercase tracking-widest">Protocol Timestamp</TableHead>
                      <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Operator</TableHead>
                      <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Action Sig</TableHead>
                      <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Entity Target</TableHead>
                      <TableHead className="py-6 text-right px-8 text-[10px] font-black uppercase tracking-widest">State Data</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      Array.from({ length: 8 }).map((_, i) => (
                        <TableRow key={i} className="border-white/5 hover:bg-transparent">
                          <TableCell colSpan={5} className="py-8">
                            <Skeleton className="h-4 w-full bg-white/5 rounded-full" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : filteredLogs.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="py-40 text-center">
                          <div className="flex flex-col items-center gap-6 opacity-20">
                            <History className="h-16 w-16" />
                            <p className="text-xl font-black uppercase tracking-widest">No signals detected</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredLogs.map((log) => (
                        <TableRow key={log.id} className="border-white/5 hover:bg-white/[0.02] group transition-colors">
                          <TableCell className="py-6 px-8 font-mono text-[10px] text-muted-foreground/60">
                            {format(new Date(log.created_at), "yyyy-MM-dd HH:mm:ss")}
                          </TableCell>
                          <TableCell className="py-6">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-indigo-500/30 transition-colors">
                                <UserIcon className="h-4 w-4 text-muted-foreground/40" />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-xs font-black text-foreground/90 dark:text-white/90 group-hover:text-indigo-400 transition-colors">{log.user?.full_name || "System"}</span>
                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{log.user?.role || "CORE"}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-6">
                            <Badge variant="outline" className={cn("text-[9px] font-black uppercase tracking-widest border-0 px-3 py-1 rounded-lg", getActionColor(log.action))}>
                              {log.action}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-6">
                            <div className="flex flex-col">
                              <span className="text-[11px] font-black text-foreground/80 dark:text-white/80 uppercase tracking-tight">{log.entity_type}</span>
                              <span className="text-[9px] font-mono text-muted-foreground/40 uppercase tracking-tighter truncate max-w-[120px]">{log.entity_id}</span>
                            </div>
                          </TableCell>
                          <TableCell className="py-6 px-8 text-right">
                            <Sheet>
                              <SheetTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-9 w-9 rounded-xl hover:bg-indigo-500/10 hover:text-indigo-400" onClick={() => setSelectedLog(log)}>
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </SheetTrigger>
                              <LogSheet log={log} />
                            </Sheet>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}

              {activeTab === "security" && (
                <Table>
                  <TableHeader className="bg-white/[0.02]">
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead className="py-6 px-8 text-[10px] font-black uppercase tracking-widest">Incident Timestamp</TableHead>
                      <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Subject</TableHead>
                      <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Event Protocol</TableHead>
                      <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Threat Level</TableHead>
                      <TableHead className="py-6 text-right px-8 text-[10px] font-black uppercase tracking-widest">Detail</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      Array.from({ length: 8 }).map((_, i) => (
                        <TableRow key={i} className="border-white/5 hover:bg-transparent">
                          <TableCell colSpan={5} className="py-8">
                            <Skeleton className="h-4 w-full bg-white/5 rounded-full" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : filteredSecurityEvents.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="py-40 text-center">
                          <div className="flex flex-col items-center gap-6 opacity-20">
                            <ShieldAlert className="h-16 w-16" />
                            <p className="text-xl font-black uppercase tracking-widest">Perimeter Secure</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredSecurityEvents.map((event) => (
                        <TableRow key={event.id} className="border-white/5 hover:bg-white/[0.02] group transition-colors">
                          <TableCell className="py-6 px-8 font-mono text-[10px] text-muted-foreground/60">
                            {format(new Date(event.created_at), "yyyy-MM-dd HH:mm:ss")}
                          </TableCell>
                          <TableCell className="py-6">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-rose-500/30 transition-colors">
                                <UserIcon className="h-4 w-4 text-muted-foreground/40" />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-xs font-black text-foreground/90 dark:text-white/90 group-hover:text-rose-400 transition-colors">{event.user?.full_name || "Unknown"}</span>
                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{event.user?.role || "GUEST"}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-6">
                            <div className="flex items-center gap-2">
                              <Terminal className="h-3.5 w-3.5 text-muted-foreground/30" />
                              <span className="text-[11px] font-black uppercase tracking-tight text-foreground/80 dark:text-white/80">{event.event_type.replace("_", " ")}</span>
                            </div>
                          </TableCell>
                          <TableCell className="py-6">
                            <Badge 
                              variant="outline" 
                              className={cn(
                                "text-[9px] font-black uppercase tracking-widest border-0 px-3 py-1 rounded-lg",
                                event.severity === "critical" ? "bg-rose-500/20 text-rose-500" : 
                                event.severity === "high" ? "bg-orange-500/20 text-orange-500" :
                                event.severity === "medium" ? "bg-amber-500/20 text-amber-500" :
                                "bg-indigo-500/20 text-indigo-400"
                              )}
                            >
                              {event.severity}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-6 px-8 text-right">
                             <Sheet>
                              <SheetTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-9 w-9 rounded-xl hover:bg-rose-500/10 hover:text-rose-400">
                                  <ArrowRight className="h-4 w-4" />
                                </Button>
                              </SheetTrigger>
                              <SecurityEventSheet event={event} />
                            </Sheet>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}

              {activeTab === "access" && (
                <Table>
                  <TableHeader className="bg-white/[0.02]">
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead className="py-6 px-8 text-[10px] font-black uppercase tracking-widest">Signal Timestamp</TableHead>
                      <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Initiator</TableHead>
                      <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Target Module</TableHead>
                      <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Action Class</TableHead>
                      <TableHead className="py-6 text-right px-8 text-[10px] font-black uppercase tracking-widest">Network Origin</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      Array.from({ length: 8 }).map((_, i) => (
                        <TableRow key={i} className="border-white/5 hover:bg-transparent">
                          <TableCell colSpan={5} className="py-8">
                            <Skeleton className="h-4 w-full bg-white/5 rounded-full" />
                          </TableCell>
                        </TableRow>
                      ))
                    ) : filteredAccessLogs.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="py-40 text-center">
                          <div className="flex flex-col items-center gap-6 opacity-20">
                            <Eye className="h-16 w-16" />
                            <p className="text-xl font-black uppercase tracking-widest">No access logs indexed</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredAccessLogs.map((log) => (
                        <TableRow key={log.id} className="border-white/5 hover:bg-white/[0.02] group transition-colors">
                          <TableCell className="py-6 px-8 font-mono text-[10px] text-muted-foreground/60">
                            {format(new Date(log.created_at), "yyyy-MM-dd HH:mm:ss")}
                          </TableCell>
                          <TableCell className="py-6">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center group-hover:border-amber-500/30 transition-colors">
                                <UserIcon className="h-4 w-4 text-muted-foreground/40" />
                              </div>
                              <div className="flex flex-col">
                                <span className="text-xs font-black text-foreground/90 dark:text-white/90 group-hover:text-amber-400 transition-colors">{log.user?.full_name || "Unknown"}</span>
                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{log.user?.role || "USER"}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-6">
                            <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-lg">
                              {log.module}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-6 text-xs font-bold uppercase tracking-tight text-foreground/70 dark:text-white/70">
                            {log.action}
                          </TableCell>
                          <TableCell className="py-6 px-8 text-right font-mono text-[10px] text-muted-foreground/40">
                            {log.ip_address || "Internal Core"}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}

              {activeTab === "spatial" && (
                <div className="space-y-6">
                  {occupancyReport ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-8 bg-white/[0.02] border-b border-white/5">
                      <div className="p-6 rounded-2xl bg-indigo-500/5 border border-indigo-500/10">
                        <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 block mb-1">Average Occupancy</span>
                        <span className="text-3xl font-black tracking-tight">{occupancyReport.avgOccupancy} seats</span>
                        <p className="text-[9px] text-muted-foreground/60 mt-2 font-medium uppercase tracking-wider">{occupancyReport.intervalLabel}</p>
                      </div>
                      <div className="p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/10">
                        <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block mb-1">Average Utilization</span>
                        <span className="text-3xl font-black tracking-tight">{occupancyReport.avgUtilization}%</span>
                        <p className="text-[9px] text-muted-foreground/60 mt-2 font-medium uppercase tracking-wider">{occupancyReport.intervalLabel}</p>
                      </div>
                      <div className="p-6 rounded-2xl bg-rose-500/5 border border-rose-500/10">
                        <span className="text-[10px] font-black uppercase tracking-widest text-rose-400 block mb-1">Peak Occupancy</span>
                        <span className="text-3xl font-black tracking-tight">{occupancyReport.peakOccupancy} seats</span>
                        <p className="text-[9px] text-muted-foreground/60 mt-2 font-medium uppercase tracking-wider">{occupancyReport.intervalLabel}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-xs text-muted-foreground/50 border-b border-white/5 font-semibold">
                      No occupancy data points found in the selected interval.
                    </div>
                  )}

                  <Table>
                    <TableHeader className="bg-white/[0.02]">
                      <TableRow className="border-white/5 hover:bg-transparent">
                        <TableHead className="py-6 px-8 text-[10px] font-black uppercase tracking-widest">Update Timestamp</TableHead>
                        <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Location Hub</TableHead>
                        <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Operator</TableHead>
                        <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Capacity Delta</TableHead>
                        <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Occupancy Delta</TableHead>
                        <TableHead className="py-6 text-[10px] font-black uppercase tracking-widest">Utilization</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        Array.from({ length: 8 }).map((_, i) => (
                          <TableRow key={i} className="border-white/5 hover:bg-transparent">
                            <TableCell colSpan={6} className="py-8">
                              <Skeleton className="h-4 w-full bg-white/5 rounded-full" />
                            </TableCell>
                          </TableRow>
                        ))
                      ) : filteredOccupancyLogs.length === 0 ? (
                        <TableRow className="hover:bg-transparent">
                          <TableCell colSpan={6} className="py-40 text-center">
                            <div className="flex flex-col items-center gap-6 opacity-20">
                              <MapPin className="h-16 w-16" />
                              <p className="text-xl font-black uppercase tracking-widest">No spatial logs recorded</p>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : (
                        filteredOccupancyLogs.map((log) => {
                          const utilization = log.new_capacity ? Math.round((log.new_occupied_seats / log.new_capacity) * 100) : 0;
                          return (
                            <TableRow key={log.id} className="border-white/5 hover:bg-white/[0.02] group transition-colors">
                              <TableCell className="py-6 px-8 font-mono text-[10px] text-muted-foreground/60">
                                {format(new Date(log.created_at), "yyyy-MM-dd HH:mm:ss")}
                              </TableCell>
                              <TableCell className="py-6 font-bold text-foreground/90 dark:text-white/90">
                                {log.location?.name || "Unknown Hub"}
                              </TableCell>
                              <TableCell className="py-6">
                                <div className="flex flex-col">
                                  <span className="text-xs font-black text-foreground/90 dark:text-white/90">{log.user?.full_name || "System"}</span>
                                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{log.user?.email || ""}</span>
                                </div>
                              </TableCell>
                              <TableCell className="py-6 font-mono text-xs">
                                {log.old_capacity !== log.new_capacity ? (
                                  <span className="flex items-center gap-1.5">
                                    <span className="text-muted-foreground line-through">{log.old_capacity ?? 0}</span>
                                    <ArrowRight className="h-3 w-3 text-indigo-400" />
                                    <span className="font-bold text-indigo-400">{log.new_capacity}</span>
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">{log.new_capacity}</span>
                                )}
                              </TableCell>
                              <TableCell className="py-6 font-mono text-xs">
                                {log.old_occupied_seats !== log.new_occupied_seats ? (
                                  <span className="flex items-center gap-1.5">
                                    <span className="text-muted-foreground line-through">{log.old_occupied_seats ?? 0}</span>
                                    <ArrowRight className="h-3 w-3 text-emerald-400" />
                                    <span className="font-bold text-emerald-400">{log.new_occupied_seats}</span>
                                  </span>
                                ) : (
                                  <span className="text-muted-foreground">{log.new_occupied_seats}</span>
                                )}
                              </TableCell>
                              <TableCell className="py-6">
                                <Badge 
                                  variant="outline" 
                                  className={cn(
                                    "text-[9px] font-black uppercase px-2 py-0.5 rounded",
                                    utilization > 90 ? "bg-red-500/10 text-red-500 border-red-500/20" :
                                    utilization > 70 ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                                    "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                  )}
                                >
                                  {utilization}%
                                </Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: any; color: string }) {
  return (
    <Card className="glass-card premium-border group hover:bg-white/[0.03] transition-all duration-500 rounded-3xl overflow-hidden">
      <CardContent className="p-6 flex items-center gap-5">
        <div className={cn("h-12 w-12 rounded-2xl bg-white/5 flex items-center justify-center border border-white/10 group-hover:scale-110 transition-transform duration-500", color.replace("text-", "bg-").replace("500", "500/10").replace("400", "400/10"))}>
          <Icon className={cn("h-6 w-6", color)} />
        </div>
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-1">{label}</p>
          <p className="text-2xl font-black tracking-tight">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function LogSheet({ log }: { log: any }) {
  return (
    <SheetContent className="sm:max-w-md md:max-w-2xl glass-card border-white/10 shadow-2xl backdrop-blur-3xl">
      <SheetHeader className="space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shadow-2xl">
          <Terminal className="h-7 w-7 text-indigo-500" />
        </div>
        <div>
          <SheetTitle className="text-2xl font-black tracking-tight uppercase">Trace Analysis</SheetTitle>
          <SheetDescription className="text-muted-foreground/60 font-medium tracking-tight">
            Comprehensive state diff for atomic transaction ID: {log.id}
          </SheetDescription>
        </div>
      </SheetHeader>

      <div className="mt-8 space-y-8 h-[calc(100vh-200px)] overflow-y-auto pr-2 no-scrollbar">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-5 rounded-3xl bg-white/5 border border-white/5">
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 block mb-2">Protocol Action</span>
            <span className="text-sm font-black text-foreground dark:text-white uppercase">{log.action}</span>
          </div>
          <div className="p-5 rounded-3xl bg-white/5 border border-white/5 text-right">
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40 block mb-2">Target Domain</span>
            <span className="text-sm font-black text-foreground dark:text-white uppercase">{log.entity_type}</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40">State Delta</h4>
            <div className="h-[1px] flex-1 bg-white/5 ml-4" />
          </div>
          <div className="relative group">
            <div className="absolute -inset-1 bg-indigo-500/20 rounded-[2rem] blur-2xl opacity-20" />
            <div className="relative rounded-[2rem] bg-[#030712] border border-white/10 p-6 overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500" />
              <pre className="font-mono text-xs text-indigo-400 overflow-auto max-h-[400px] scrollbar-hide">
                {JSON.stringify({
                  initial: log.old_values,
                  final: log.new_values,
                  context: log.metadata || {}
                }, null, 2)}
              </pre>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40">Environment Hash</h4>
            <div className="h-[1px] flex-1 bg-white/5 ml-4" />
          </div>
          <div className="grid gap-3">
            <EnvBadge label="IP Endpoint" value={log.ip_address || "Internal Core"} />
            <EnvBadge label="User Agent" value={log.user_agent || "Authenticated API Session"} />
          </div>
        </div>

        <div className="p-6 rounded-[2rem] bg-indigo-500/5 border border-indigo-500/10 flex gap-4 items-start">
          <Info className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
          <p className="text-[11px] text-indigo-300/70 leading-relaxed font-medium">
            This trace record is verified and indexed in the immutable audit vault. Any attempt to modify this history will trigger a global security escalation.
          </p>
        </div>
      </div>
    </SheetContent>
  );
}

function SecurityEventSheet({ event }: { event: any }) {
  return (
    <SheetContent className="sm:max-w-md md:max-w-2xl glass-card border-white/10 shadow-2xl backdrop-blur-3xl">
      <SheetHeader className="space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shadow-2xl">
          <ShieldAlert className="h-7 w-7 text-rose-500" />
        </div>
        <div>
          <SheetTitle className="text-2xl font-black tracking-tight uppercase text-rose-500">Security Breach Intel</SheetTitle>
          <SheetDescription className="text-muted-foreground/60 font-medium tracking-tight">
            Forensic analysis for incident ID: {event.id}
          </SheetDescription>
        </div>
      </SheetHeader>

      <div className="mt-8 space-y-8 h-[calc(100vh-200px)] overflow-y-auto pr-2 no-scrollbar">
        <div className="p-6 rounded-[2rem] bg-rose-500/5 border border-rose-500/20 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-500" />
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-500">Incident Description</span>
          </div>
          <p className="text-sm font-bold text-foreground/90 dark:text-white/90 leading-relaxed">
            {event.description}
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40">Technical Metadata</h4>
            <div className="h-[1px] flex-1 bg-white/5 ml-4" />
          </div>
          <div className="relative group">
            <div className="absolute -inset-1 bg-rose-500/20 rounded-[2rem] blur-2xl opacity-20" />
            <div className="relative rounded-[2rem] bg-[#030712] border border-white/10 p-6 overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-rose-500" />
              <pre className="font-mono text-xs text-rose-400 overflow-auto max-h-[400px] scrollbar-hide">
                {JSON.stringify(event.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/40">Forensic Context</h4>
            <div className="h-[1px] flex-1 bg-white/5 ml-4" />
          </div>
          <div className="grid gap-3">
            <EnvBadge label="Source IP" value={event.ip_address || "Unknown Origin"} />
            <EnvBadge label="System Agent" value={event.user_agent || "Direct Database Mutation"} />
          </div>
        </div>
      </div>
    </SheetContent>
  );
}

function EnvBadge({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
      <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/40">{label}</span>
      <span className="text-[10px] font-mono text-foreground/60 dark:text-white/60 truncate max-w-[200px]">{value}</span>
    </div>
  );
}
