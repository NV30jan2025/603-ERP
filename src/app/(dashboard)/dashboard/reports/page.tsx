"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { 
  FileText, 
  Plus, 
  Eye, 
  CheckCircle2, 
  Activity, 
  Search, 
  Filter, 
  Download, 
  AlertCircle,
  Zap,
  Shield,
  Clock,
  History,
  CheckCircle,
  XCircle,
  Layers,
  ArrowUpRight,
  User,
  MapPin,
  LayoutGrid,
  List,
  ChevronRight,
  Box,
  Thermometer,
  Wifi,
  Package,
  TriangleAlert,
  Info
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/empty-state";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { REPORT_TYPES } from "@/lib/constants";
import { DataTable } from "@/components/shared/data-table";
import { 
  approveReport, 
  getReports, 
  rejectReport, 
  reviewReport, 
  getReportSummary,
  getReportDetail 
} from "@/app/actions/reports";
import { format } from "date-fns";
import { toast } from "sonner";
import { SubmitReportDialog } from "./submit-report-dialog";
import { getReportColumns } from "./columns";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useSession } from "@/components/auth-provider";
import { useRealtime } from "@/hooks/use-realtime";

export default function ReportsPage() {
  const { data: session } = useSession();
  const [reports, setReports] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [viewMode, setViewMode] = useState<"feed" | "table">("feed");
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [reportDetail, setReportDetail] = useState<any | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(false);


  const fetchReports = useCallback(async () => {
    setIsLoading(true);
    try {
      const [reportsData, summaryData] = await Promise.all([
        getReports(activeTab === "all" ? undefined : activeTab),
        getReportSummary()
      ]);
      setReports(reportsData || []);
      setSummary(summaryData);
    } catch (error) {
      toast.error("Failed to sync intelligence feed");
    } finally {
      setIsLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useRealtime({
    table: "reports",
    onData: () => fetchReports(),
  });

  const handleViewDetail = async (report: any) => {
    setSelectedReportId(report.id);
    setIsDetailOpen(true);
    setIsDetailLoading(true);
    try {
      const detail = await getReportDetail(report.id);
      setReportDetail(detail);
    } catch (error) {
      toast.error("Failed to intercept report detail");
      setIsDetailOpen(false);
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleReview = async (id: string) => {
    try {
      await reviewReport(id);
      toast.success("Intelligence packet verified");
      fetchReports();
      if (isDetailOpen) {
        const detail = await getReportDetail(id);
        setReportDetail(detail);
      }
    } catch (error) {
      toast.error("Verification sequence failed");
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await approveReport(id);
      toast.success("Report approved and archived");
      fetchReports();
      setIsDetailOpen(false);
    } catch (error) {
      toast.error("Approval protocol failed");
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt("Enter reason for rejection:");
    if (!reason) return;
    try {
      await rejectReport(id, reason);
      toast.success("Report rejected and sent for revision");
      fetchReports();
      setIsDetailOpen(false);
    } catch (error) {
      toast.error("Rejection protocol failed");
    }
  };



  const columns = getReportColumns(handleViewDetail, handleReview);

  return (
    <PermissionGate permission="reports:read" fallback={<AccessDenied />}>
      <div className="space-y-8 pb-12">
        {/* Cinematic Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="h-2 w-8 bg-primary rounded-full" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/60">Notification Center</span>
            </div>
            <h1 className="text-5xl font-black tracking-tighter text-gradient uppercase italic">Operational Reports</h1>
            <p className="text-sm font-medium text-muted-foreground/60 max-w-lg">
              Monitor, verify, and archive daily operational intelligence from all Workved Portal hubs.
            </p>
          </div>
          <div className="flex items-center gap-3">
             <PermissionGate permission="reports:create">
                <SubmitReportDialog 
                  reportType={activeTab === "all" ? undefined : activeTab as any} 
                  onSuccess={fetchReports}
                />
             </PermissionGate>
          </div>
        </div>

        {/* Intelligence Summary Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
           <StatCard 
             title="Total Logs" 
             value={summary?.total?.toString() || "0"} 
             description="Lifecycle intelligence packets" 
             icon={FileText}
             colorClass="bg-blue-500 shadow-blue-500/20"
             delay="delay-0"
           />
           <StatCard 
             title="Awaiting Review" 
             value={summary?.pending?.toString() || "0"} 
             description="Critical packets pending verification" 
             icon={Activity}
             colorClass="bg-amber-500 shadow-amber-500/20"
             trend={summary?.total > 0 ? `${((summary?.pending / summary?.total) * 100).toFixed(0)}%` : "0%"}
             delay="delay-75"
           />
           <StatCard 
             title="Approved Intel" 
             value={summary?.approved?.toString() || "0"} 
             description="Verified operational records" 
             icon={CheckCircle}
             colorClass="bg-emerald-500 shadow-emerald-500/20"
             delay="delay-150"
           />
           <StatCard 
             title="Rejection Rate" 
             value={summary?.rejected?.toString() || "0"} 
             description="Packets requiring correction" 
             icon={XCircle}
             colorClass="bg-red-500 shadow-red-500/20"
             delay="delay-200"
           />
        </div>

        {/* Telemetry Control Panel */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white/5 p-2 rounded-2xl border border-white/10 backdrop-blur-md">
            <TabsList className="bg-transparent h-12 p-1 overflow-x-auto justify-start lg:justify-center">
              <TabsTrigger value="all" className="rounded-xl px-4 lg:px-6 text-[9px] lg:text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white transition-all whitespace-nowrap">All Streams</TabsTrigger>
              {REPORT_TYPES.map((type) => (
                <TabsTrigger key={type.value} value={type.value} className="rounded-xl px-4 lg:px-6 text-[9px] lg:text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-primary data-[state=active]:text-white transition-all whitespace-nowrap">
                  {type.label.split(' ')[0]}
                </TabsTrigger>
              ))}
            </TabsList>
            
            <div className="flex items-center gap-3 px-2">
              <div className="flex bg-white/5 rounded-xl p-1 border border-white/10">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className={cn("h-8 w-8 p-0 rounded-lg", viewMode === 'feed' && "bg-white/10 text-primary")}
                  onClick={() => setViewMode('feed')}
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className={cn("h-8 w-8 p-0 rounded-lg", viewMode === 'table' && "bg-white/10 text-primary")}
                  onClick={() => setViewMode('table')}
                >
                  <List className="h-4 w-4" />
                </Button>
              </div>

            </div>
          </div>

          <TabsContent value={activeTab} className="m-0 mt-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {reports.length === 0 && !isLoading ? (
              <Card className="glass-card premium-border overflow-hidden">
                <CardContent className="p-0">
                  <div className="py-24">
                    <EmptyState
                      icon={Layers}
                      title="No Intelligence Detected"
                      description={`Satellite scan shows no ${activeTab} reports submitted in this sector.`}
                    />
                  </div>
                </CardContent>
              </Card>
            ) : viewMode === 'table' ? (
              <Card className="glass-card premium-border overflow-hidden">
                <CardContent className="p-0">
                  <DataTable
                    columns={columns}
                    data={reports}
                    isLoading={isLoading}
                    searchKey="reporter"
                    searchPlaceholder="Search by reporter..."
                  />
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-64 rounded-3xl bg-white/5 animate-pulse border border-white/10" />
                  ))
                ) : (
                  reports.map((report) => (
                    <ReportFeedCard 
                      key={report.id} 
                      report={report} 
                      onClick={() => handleViewDetail(report)} 
                    />
                  ))
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Operation Intel Sheet (Detail View) */}
        <Sheet open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <SheetContent className="sm:max-w-2xl glass border-l border-white/10 p-0 overflow-hidden">
            {isDetailLoading ? (
              <div className="h-full flex flex-col items-center justify-center space-y-4">
                <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                <p className="text-[10px] font-black uppercase tracking-widest text-primary animate-pulse">Decrypting Intel Packet...</p>
              </div>
            ) : reportDetail ? (
              <div className="h-full flex flex-col">
                <div className="p-8 space-y-6">
                  <SheetHeader className="space-y-4 text-left">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="bg-primary/10 border-primary/20 text-primary text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1">
                        Report ID: {reportDetail.report.id.slice(0, 8)}
                      </Badge>
                      <div className="flex items-center gap-2">
                        <div className={cn("h-2 w-2 rounded-full animate-pulse", 
                          reportDetail.report.status === 'approved' ? 'bg-emerald-500' : 
                          reportDetail.report.status === 'rejected' ? 'bg-red-500' : 'bg-amber-500'
                        )} />
                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Status: {reportDetail.report.status}</span>
                      </div>
                    </div>
                    
                    <div>
                      <SheetTitle className="text-3xl font-black tracking-tighter uppercase italic text-gradient">
                        {reportDetail.report.report_type.replace('_', ' ')} Intel
                      </SheetTitle>
                      <SheetDescription className="text-xs font-bold text-muted-foreground/60 uppercase tracking-widest flex items-center gap-2 mt-1">
                        <User className="h-3 w-3" /> {reportDetail.report.users?.full_name} 
                        <Separator orientation="vertical" className="h-3 mx-1 bg-white/10" />
                        <MapPin className="h-3 w-3" /> {reportDetail.report.locations?.name}
                        <Separator orientation="vertical" className="h-3 mx-1 bg-white/10" />
                        <Clock className="h-3 w-3" /> {format(new Date(reportDetail.report.submitted_at), "PPP p")}
                      </SheetDescription>
                    </div>
                  </SheetHeader>

                  <div className="grid grid-cols-2 gap-4">
                     <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                        <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Reporter Node</p>
                        <p className="text-xs font-bold uppercase italic">{reportDetail.report.users?.role}</p>
                     </div>
                     <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
                        <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">Sector HUB</p>
                        <p className="text-xs font-bold uppercase italic">{reportDetail.report.locations?.name || 'Global'}</p>
                     </div>
                  </div>
                </div>

                <Separator className="bg-white/10" />

                <ScrollArea className="flex-1 p-8">
                  <div className="space-y-8 pb-12">
                    {/* Primary Content */}
                    <div className="space-y-3">
                      <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary flex items-center gap-2">
                         <Zap className="h-3 w-3" /> Summary Intelligence
                      </h4>
                      <div className="p-5 rounded-2xl bg-white/5 border border-white/10 text-sm leading-relaxed whitespace-pre-wrap font-medium">
                        {reportDetail.report.content}
                      </div>
                    </div>

                    {/* Structured Entries */}
                    {reportDetail.entries?.length > 0 && (
                      <div className="space-y-6">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary flex items-center gap-2">
                           <Layers className="h-3 w-3" /> Modular Logs
                        </h4>
                        
                        {reportDetail.entries.map((entry: any, idx: number) => (
                          <div key={idx} className="space-y-6">
                            {/* Standard Fields */}
                            <div className="grid grid-cols-1 gap-4">
                              {entry.completed_work && (
                                <div className="space-y-2">
                                  <p className="text-[9px] font-black uppercase tracking-widest text-emerald-500/60 ml-1">Completed Objectives</p>
                                  <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 text-xs font-medium whitespace-pre-wrap">
                                    {entry.completed_work}
                                  </div>
                                </div>
                              )}
                              {entry.pending_work && (
                                <div className="space-y-2">
                                  <p className="text-[9px] font-black uppercase tracking-widest text-amber-500/60 ml-1">Pending Protocols</p>
                                  <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10 text-xs font-medium whitespace-pre-wrap">
                                    {entry.pending_work}
                                  </div>
                                </div>
                              )}
                              {entry.blockers && (
                                <div className="space-y-2">
                                  <p className="text-[9px] font-black uppercase tracking-widest text-red-500/60 ml-1">Critical Blockers</p>
                                  <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/10 text-xs font-medium whitespace-pre-wrap">
                                    {entry.blockers}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Metadata Rendering */}
                            {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                              <div className="space-y-4">
                                <p className="text-[9px] font-black uppercase tracking-widest text-primary/60 ml-1">Telemetry Data</p>
                                <div className="grid grid-cols-2 gap-4">
                                  {reportDetail.report.report_type === 'facility_audit' && (
                                    <>
                                      <MetadataCard 
                                        icon={Shield} 
                                        label="Cleanliness" 
                                        value={`${entry.metadata.cleanliness}/5`} 
                                        subValue={["Poor", "Fair", "Good", "Great", "Pristine"][parseInt(entry.metadata.cleanliness)-1]}
                                      />
                                      <MetadataCard 
                                        icon={Thermometer} 
                                        label="HVAC" 
                                        value={entry.metadata.hvac_status} 
                                        color={entry.metadata.hvac_status === 'working' ? 'text-emerald-500' : 'text-red-500'}
                                      />
                                      <MetadataCard 
                                        icon={Wifi} 
                                        label="Network" 
                                        value={entry.metadata.internet_status} 
                                        color={entry.metadata.internet_status === 'stable' ? 'text-emerald-500' : 'text-amber-500'}
                                      />
                                      {entry.metadata.maintenance_issues && (
                                        <div className="col-span-2 p-4 rounded-2xl bg-white/5 border border-white/10">
                                          <p className="text-[9px] font-black uppercase text-muted-foreground mb-1">Maintenance Notes</p>
                                          <p className="text-xs font-medium">{entry.metadata.maintenance_issues}</p>
                                        </div>
                                      )}
                                    </>
                                  )}

                                  {reportDetail.report.report_type === 'inventory_check' && entry.metadata.stock_levels && (
                                    <>
                                      {Object.entries(entry.metadata.stock_levels).map(([item, status]: [string, any]) => (
                                        <MetadataCard 
                                          key={item}
                                          icon={Package} 
                                          label={item} 
                                          value={status} 
                                          color={status === 'ok' ? 'text-emerald-500' : status === 'low' ? 'text-amber-500' : 'text-red-500'}
                                        />
                                      ))}
                                    </>
                                  )}

                                  {reportDetail.report.report_type === 'community_incident' && (
                                    <>
                                      <div className="col-span-2 p-4 rounded-2xl bg-white/5 border border-white/10">
                                        <p className="text-[9px] font-black uppercase text-muted-foreground mb-1">Involved Parties</p>
                                        <p className="text-xs font-medium">{entry.metadata.parties}</p>
                                      </div>
                                      <MetadataCard 
                                        icon={TriangleAlert} 
                                        label="Resolution" 
                                        value={entry.metadata.resolution_status} 
                                        color={entry.metadata.resolution_status === 'resolved' ? 'text-emerald-500' : 'text-amber-500'}
                                      />
                                    </>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Attachments */}
                    {reportDetail.attachments?.length > 0 && (
                      <div className="space-y-4">
                         <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary flex items-center gap-2">
                           <Eye className="h-3 w-3" /> Intelligence Assets
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          {reportDetail.attachments.map((file: any, idx: number) => (
                            <a 
                              key={idx} 
                              href={file.file_url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="group relative aspect-video rounded-2xl overflow-hidden border border-white/10 bg-white/5 hover:border-primary/50 transition-all"
                            >
                              {file.mime_type?.startsWith('image/') ? (
                                <img src={file.file_url} alt={file.file_name} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                              ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center p-4">
                                  <FileText className="h-8 w-8 text-muted-foreground/40 mb-2" />
                                  <p className="text-[10px] font-bold text-center truncate w-full">{file.file_name}</p>
                                </div>
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                                <p className="text-[9px] font-black uppercase tracking-widest text-white">View Original Asset</p>
                              </div>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Reviews & Actions */}
                    {reportDetail.reviews?.length > 0 && (
                      <div className="space-y-4">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-primary flex items-center gap-2">
                           <History className="h-3 w-3" /> Audit History
                        </h4>
                        <div className="space-y-3">
                          {reportDetail.reviews.map((review: any, idx: number) => (
                            <div key={idx} className="flex items-start gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                              <div className={cn(
                                "h-8 w-8 rounded-full flex items-center justify-center",
                                review.action === 'approved' ? 'bg-emerald-500/20 text-emerald-500' : 
                                review.action === 'rejected' ? 'bg-red-500/20 text-red-500' : 'bg-blue-500/20 text-blue-500'
                              )}>
                                {review.action === 'approved' ? <CheckCircle className="h-4 w-4" /> : 
                                 review.action === 'rejected' ? <XCircle className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </div>
                              <div className="flex-1 space-y-1">
                                <div className="flex items-center justify-between">
                                  <p className="text-xs font-black uppercase italic">{review.action} by {review.users?.full_name}</p>
                                  <span className="text-[9px] font-medium text-muted-foreground/40">{format(new Date(review.created_at), "MMM d, HH:mm")}</span>
                                </div>
                                {review.reason && <p className="text-xs text-muted-foreground font-medium">{review.reason}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>

                {/* Footer Actions */}
                <div className="p-8 bg-white/[0.02] border-t border-white/10">
                   <div className="flex flex-col gap-3">
                     <PermissionGate permission="reports:update">
                       {reportDetail.report.status === 'submitted' || reportDetail.report.status === 'reviewed' ? (
                         <div className="grid grid-cols-2 gap-3">
                            <Button 
                              variant="outline" 
                              className="h-12 rounded-xl border-white/10 bg-white/5 text-[10px] font-black uppercase tracking-widest hover:bg-white/10"
                              onClick={() => handleReview(reportDetail.report.id)}
                              disabled={reportDetail.report.status === 'reviewed'}
                            >
                              {reportDetail.report.status === 'reviewed' ? 'Verified' : 'Verify Intel'}
                            </Button>
                            <Button 
                              className="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest"
                              onClick={() => handleApprove(reportDetail.report.id)}
                            >
                              Approve Packet
                            </Button>
                            <Button 
                              variant="destructive" 
                              className="h-12 rounded-xl col-span-2 text-[10px] font-black uppercase tracking-widest"
                              onClick={() => handleReject(reportDetail.report.id)}
                            >
                              Reject & Request Revision
                            </Button>
                         </div>
                       ) : (
                         <div className="flex items-center justify-center p-4 rounded-2xl bg-white/5 border border-white/5 italic text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
                            Protocol Finalized - Read Only Access
                         </div>
                       )}
                     </PermissionGate>
                     <Button 
                       variant="ghost" 
                       className="w-full text-[10px] font-black uppercase tracking-widest text-muted-foreground/40"
                       onClick={() => setIsDetailOpen(false)}
                     >
                       Close Signal
                     </Button>
                   </div>
                </div>
              </div>
            ) : null}
          </SheetContent>
        </Sheet>
      </div>
    </PermissionGate>
  );
}

// Metadata Card for Detail View
function MetadataCard({ icon: Icon, label, value, subValue, color }: { icon: any, label: string, value: string, subValue?: string, color?: string }) {
  return (
    <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
      <div className="flex items-center gap-2 mb-1">
        <Icon className="h-3 w-3 text-muted-foreground/60" />
        <p className="text-[9px] font-black text-muted-foreground uppercase tracking-widest">{label}</p>
      </div>
      <div className="flex items-baseline gap-2">
        <p className={cn("text-sm font-black uppercase italic", color)}>{value}</p>
        {subValue && <p className="text-[9px] font-bold text-muted-foreground/40 uppercase">{subValue}</p>}
      </div>
    </div>
  );
}

// Report Feed Card component
function ReportFeedCard({ report, onClick }: { report: any, onClick: () => void }) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-emerald-500';
      case 'rejected': return 'bg-red-500';
      case 'reviewed': return 'bg-blue-500';
      default: return 'bg-amber-500';
    }
  };

  return (
    <Card 
      className="group glass-card premium-border overflow-hidden card-hover cursor-pointer"
      onClick={onClick}
    >
      <CardContent className="p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest bg-primary/10 border-primary/20 text-primary">
              {report.report_type.replace('_', ' ')}
            </Badge>
            <h4 className="text-lg font-black tracking-tighter uppercase italic line-clamp-1">{report.users?.full_name}</h4>
          </div>
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1.5">
              <div className={cn("h-1.5 w-1.5 rounded-full", getStatusColor(report.status))} />
              <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">{report.status}</span>
            </div>
            <span className="text-[9px] font-bold text-muted-foreground/40 uppercase">{format(new Date(report.submitted_at), "HH:mm")}</span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-xs text-muted-foreground/80 line-clamp-2 italic font-medium">
          "{report.content}"
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-3 w-3 text-primary/60" />
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">{report.locations?.name || 'Base Hub'}</span>
          </div>
          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-lg group-hover:bg-primary group-hover:text-white transition-all">
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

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
          <div className={cn("absolute -top-10 -right-10 h-32 w-32 rounded-full blur-[60px] opacity-10 transition-all duration-500 group-hover:opacity-20 group-hover:scale-150", colorClass)} />
          
          <div className="flex items-start justify-between relative z-10">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center shadow-lg transition-transform group-hover:scale-110", colorClass)}>
                  <Icon className="h-4 w-4 text-white" />
                </div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">{title}</p>
              </div>
              
              <div className="space-y-1">
                <div className="flex items-baseline gap-2">
                  <h3 className="text-4xl font-black tracking-tighter text-gradient italic">{value}</h3>
                  {trend && (
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-[10px] font-bold py-0 h-5 px-1.5 rounded-md">
                      {trend}
                    </Badge>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground/80 font-bold uppercase tracking-tight">
                  {description}
                </p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
