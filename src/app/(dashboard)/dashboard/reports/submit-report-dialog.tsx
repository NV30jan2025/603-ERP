"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, Loader2, Building2, ClipboardList, AlertCircle, Calendar, ArrowRight, FileText, CheckCircle2, Sparkles, Mic } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { parseRawTextForReport } from "@/lib/ai/client";
import { cn } from "@/lib/utils";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useSession } from "@/components/auth-provider";
import { submitReport } from "@/app/actions/reports";
import { getLocations } from "@/app/actions/locations";
import { REPORT_TYPES } from "@/lib/constants";
import { getTodayCompletedTasks } from "@/app/actions/tasks";
import { isUserCheckedInToday } from "@/app/actions/attendance";
import { FileUploadField, type UploadedOperationalFile } from "@/components/shared/file-upload-field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";


const reportSchema = z.object({
  report_type: z.enum(["work_report", "morning", "midday", "end_of_day", "facility_audit", "inventory_check", "community_incident", "compliance_report"]),
  content: z.string().min(10, "Summary must be at least 10 characters long"),
  location_id: z.string().min(1, "Location is required"),
  
  // Standard Fields
  completed_work: z.string().optional(),
  pending_work: z.string().optional(),
  blockers: z.string().optional(),
  
  // Facility Audit Fields
  cleanliness: z.string().optional(),
  maintenance_issues: z.string().optional(),
  hvac_status: z.string().optional(),
  internet_status: z.string().optional(),
  
  // Inventory Fields
  stock_coffee: z.string().optional(),
  stock_tea: z.string().optional(),
  stock_stationery: z.string().optional(),
  stock_paper: z.string().optional(),
  
  // Incident Fields
  incident_parties: z.string().optional(),
  incident_resolution: z.string().optional(),
  
  notes: z.string().optional(),
});

type ReportFormValues = z.infer<typeof reportSchema>;

interface SubmitReportDialogProps {
  reportType?: string;
  onSuccess?: () => void;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function getReportTypeByTime() {
  return "work_report";
}

export function SubmitReportDialog({ reportType, onSuccess, trigger, open: externalOpen, onOpenChange: setExternalOpen }: SubmitReportDialogProps) {
  const { data: session } = useSession();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = setExternalOpen !== undefined ? setExternalOpen : setInternalOpen;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [locations, setLocations] = useState<any[]>([]);
  const [attachments, setAttachments] = useState<UploadedOperationalFile[]>([]);
  const [selectedType, setSelectedType] = useState<string>(reportType || getReportTypeByTime());
  const [isFetchingTasks, setIsFetchingTasks] = useState(false);
  const [attendanceStatus, setAttendanceStatus] = useState<{ checkedIn: boolean; status: string | null; locationId: string | null } | null>(null);

  const [showAiAssist, setShowAiAssist] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [isParsing, setIsParsing] = useState(false);

  const {
    isListening,
    isSupported: isSpeechSupported,
    transcript,
    startListening,
    stopListening
  } = useSpeechRecognition({
    onEnd: (finalTranscript) => {
      setAiInput((prev) => (prev ? `${prev} ${finalTranscript}` : finalTranscript));
    }
  });

  const handleAiParse = async () => {
    if (!aiInput.trim()) return;
    setIsParsing(true);
    try {
      const result = await parseRawTextForReport(aiInput);
      if (result) {
        if (result.report_type) {
          setSelectedType(result.report_type);
          form.setValue("report_type", result.report_type, { shouldDirty: true, shouldValidate: true });
        }
        if (result.location_id) form.setValue("location_id", result.location_id, { shouldDirty: true, shouldValidate: true });
        if (result.content) form.setValue("content", result.content, { shouldDirty: true, shouldValidate: true });
        if (result.completed_work) form.setValue("completed_work", result.completed_work, { shouldDirty: true, shouldValidate: true });
        if (result.pending_work) form.setValue("pending_work", result.pending_work, { shouldDirty: true, shouldValidate: true });
        if (result.blockers) form.setValue("blockers", result.blockers, { shouldDirty: true, shouldValidate: true });
        if (result.cleanliness) form.setValue("cleanliness", result.cleanliness, { shouldDirty: true, shouldValidate: true });
        if (result.maintenance_issues) form.setValue("maintenance_issues", result.maintenance_issues, { shouldDirty: true, shouldValidate: true });
        if (result.hvac_status) form.setValue("hvac_status", result.hvac_status, { shouldDirty: true, shouldValidate: true });
        if (result.internet_status) form.setValue("internet_status", result.internet_status, { shouldDirty: true, shouldValidate: true });
        if (result.stock_coffee) form.setValue("stock_coffee", result.stock_coffee, { shouldDirty: true, shouldValidate: true });
        if (result.stock_tea) form.setValue("stock_tea", result.stock_tea, { shouldDirty: true, shouldValidate: true });
        if (result.stock_stationery) form.setValue("stock_stationery", result.stock_stationery, { shouldDirty: true, shouldValidate: true });
        if (result.stock_paper) form.setValue("stock_paper", result.stock_paper, { shouldDirty: true, shouldValidate: true });
        if (result.incident_parties) form.setValue("incident_parties", result.incident_parties, { shouldDirty: true, shouldValidate: true });
        if (result.incident_resolution) form.setValue("incident_resolution", result.incident_resolution, { shouldDirty: true, shouldValidate: true });
        if (result.notes) form.setValue("notes", result.notes, { shouldDirty: true, shouldValidate: true });

        toast.success("Report details parsed and auto-filled successfully!");
      }
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to parse report using AI: " + err.message);
    } finally {
      setIsParsing(false);
    }
  };

  const handleAutoFillTasks = async () => {
    setIsFetchingTasks(true);
    try {
      const tasks = await getTodayCompletedTasks();
      if (tasks.length === 0) {
        toast.info("No completed tasks found for today.");
        return;
      }
      
      const taskList = tasks.map(t => `- ${t.title}`).join("\n");
      const currentText = form.getValues("completed_work") || "";
      const newText = currentText ? `${currentText}\n\nAutomated Task Sync:\n${taskList}` : `Automated Task Sync:\n${taskList}`;
      
      form.setValue("completed_work", newText, { shouldDirty: true });
      toast.success("Tasks auto-filled successfully!");
    } catch (error) {
      toast.error("Failed to fetch tasks.");
    } finally {
      setIsFetchingTasks(false);
    }
  };

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      report_type: (reportType || getReportTypeByTime()) as ReportFormValues["report_type"],
      content: "",
      location_id: (session?.user as any)?.location_id || (session?.user as any)?.locationId || localStorage.getItem("last_selected_location") || "",
      completed_work: "",
      pending_work: "",
      blockers: "",
      cleanliness: "4",
      maintenance_issues: "",
      hvac_status: "working",
      internet_status: "stable",
      stock_coffee: "ok",
      stock_tea: "ok",
      stock_stationery: "ok",
      stock_paper: "ok",
      incident_parties: "",
      incident_resolution: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (reportType) {
      setSelectedType(reportType);
      form.setValue("report_type", reportType as any);
    } else if (open) {
      const type = getReportTypeByTime();
      setSelectedType(type);
      form.setValue("report_type", type as any);
    }
  }, [reportType, form, open]);

  useEffect(() => {
    const loadLocations = async () => {
      try {
        const data = await getLocations();
        setLocations(data || []);
        
        const userLocId = (session?.user as any)?.location_id || (session?.user as any)?.locationId;
        const cachedLocId = localStorage.getItem("last_selected_location");
        
        if (!form.getValues("location_id")) {
          if (cachedLocId && data?.some(l => l.id === cachedLocId)) {
            form.setValue("location_id", cachedLocId);
          } else if (userLocId) {
            form.setValue("location_id", userLocId);
          }
        }
      } catch (error) {
        console.error("Failed to load locations:", error);
      }
    };
    if (open) {
      loadLocations();
    }
  }, [open, session, form]);

  // ── INTERCONNECTION: Attendance Gate ──
  useEffect(() => {
    if (open) {
      isUserCheckedInToday()
        .then(setAttendanceStatus)
        .catch(() => setAttendanceStatus(null));
    }
  }, [open]);

  const showAttendanceWarning = attendanceStatus && !attendanceStatus.checkedIn && selectedType === "work_report";

  async function onSubmit(values: ReportFormValues) {
    if (!session?.user?.id) {
      toast.error("Unauthenticated. Please sign in.");
      return;
    }

    setIsSubmitting(true);
    try {
      let metadata = {};
      if (values.report_type === "facility_audit") {
        metadata = {
          cleanliness_score: values.cleanliness,
          maintenance: values.maintenance_issues,
          hvac: values.hvac_status,
          internet: values.internet_status,
        };
      } else if (values.report_type === "inventory_check") {
        metadata = {
          stock: {
            coffee: values.stock_coffee,
            tea: values.stock_tea,
            stationery: values.stock_stationery,
            paper: values.stock_paper,
          }
        };
      } else if (values.report_type === "community_incident") {
        metadata = {
          parties: values.incident_parties,
          resolution_status: values.incident_resolution,
        };
      }

      await submitReport({
        user_id: session.user.id,
        location_id: values.location_id,
        report_type: values.report_type,
        content: values.content,
        entries: {
          completed_work: values.completed_work,
          pending_work: values.pending_work,
          blockers: values.blockers,
          notes: values.notes,
          metadata,
        },
        attachments: attachments.map((file) => ({
          path: file.path,
          fileName: file.fileName,
          signedUrl: file.signedUrl,
          mimeType: file.mimeType,
          fileSize: file.fileSize,
        })),
      });
      
      toast.success("Intelligence report submitted and logged");
      // Cache the location
      if (values.location_id) {
        localStorage.setItem("last_selected_location", values.location_id);
      }
      setOpen(false);
      form.reset();
      setAttachments([]);
      onSuccess?.();
    } catch (error) {
      toast.error("Failed to submit intel report.");
    } finally {
      setIsSubmitting(false);
    }
  }

  const isStandardReport = ["morning", "midday", "end_of_day"].includes(selectedType);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="rounded-xl px-6 h-12 bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-lg shadow-primary/20 transition-all active:scale-95 group">
            <Plus className="mr-2 h-4 w-4 group-hover:rotate-90 transition-transform duration-300" />
            Submit Report
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] glass-card premium-border border-none text-foreground ring-1 ring-white/10 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold tracking-tight text-gradient uppercase italic">
            {REPORT_TYPES.find(t => t.value === selectedType)?.label || "Submit Report"}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground/80">
            Authorized: {session?.user?.name || "User"} | Hub: {locations.find(l => l.id === form.watch("location_id"))?.name || "Base Hub"}
          </DialogDescription>
        </DialogHeader>

        {/* AI Assistant Section */}
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-primary/10 p-1.5 text-primary">
                <Sparkles className="h-4 w-4 animate-pulse" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-foreground">AI Smart-Fill & Voice Assistant</h4>
                <p className="text-[10px] text-muted-foreground">Type or speak, and AI will pre-populate the form</p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-primary hover:text-primary hover:bg-primary/10 px-2 cursor-pointer"
              onClick={() => setShowAiAssist(!showAiAssist)}
            >
              {showAiAssist ? "Hide" : "Open Assistant"}
            </Button>
          </div>
          
          {showAiAssist && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-1 duration-200">
              <div className="relative">
                <Textarea
                  placeholder="e.g., Today at Andheri: completed cafeteria check-in, hvac working fine, cleanliness 5, tea stock is low."
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  className="pr-12 text-xs min-h-[70px] bg-background/50 backdrop-blur-sm text-foreground"
                />
                {isSpeechSupported && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className={cn(
                      "absolute right-2 bottom-2 h-8 w-8 rounded-full border cursor-pointer",
                      isListening 
                        ? "bg-rose-500 hover:bg-rose-600 text-white animate-pulse" 
                        : "hover:bg-accent text-muted-foreground"
                    )}
                    onClick={isListening ? stopListening : startListening}
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                )}
              </div>
              
              {transcript && (
                <div className="text-[10px] text-muted-foreground bg-accent/30 p-2 rounded-md border border-dashed">
                  <strong>Voice Transcript:</strong> {transcript}
                </div>
              )}
              
              <Button
                type="button"
                size="sm"
                className="w-full text-xs font-semibold h-8 cursor-pointer"
                disabled={isParsing || !aiInput.trim()}
                onClick={handleAiParse}
              >
                {isParsing ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Analyzing with AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                    Auto-Fill Form
                  </>
                )}
              </Button>
            </div>
          )}
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Tabs value={selectedType} onValueChange={(v) => {
              if (!v) return;
              setSelectedType(v);
              form.setValue("report_type", v as any);
            }} className="w-full">
              <TabsList className="flex flex-wrap gap-2 bg-transparent h-auto p-0 mb-6">
                {REPORT_TYPES.filter(type => session?.user?.role !== "employee" || type.value === "work_report").map(type => (
                  <TabsTrigger 
                    key={type.value} 
                    value={type.value}
                    className="flex-1 min-w-[80px] sm:min-w-[100px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground bg-secondary/40 border border-white/10 text-muted-foreground hover:text-foreground hover:bg-white/10 h-10 text-[10px] uppercase font-black tracking-widest rounded-lg transition-all"
                  >
                    {type.label.split(' ')[0]}
                  </TabsTrigger>
                ))}
              </TabsList>

                {showAttendanceWarning && (
                  <div className="flex items-center gap-3 bg-warning/15 border border-warning/40 rounded-xl p-3 mb-2 animate-in fade-in slide-in-from-top-2">
                    <AlertCircle className="h-5 w-5 text-warning shrink-0" />
                    <div className="text-xs text-warning/90">
                      <span className="font-bold">Not checked in today.</span> You haven't marked attendance. Your report will still be submitted, but it may be flagged for review.
                    </div>
                  </div>
                )}

              <div className="space-y-6 py-2">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="location_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70">Target Hub</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background/70 dark:bg-black/35 border-white/20 h-11 rounded-xl shadow-inner shadow-black/20">
                              <SelectValue placeholder="Select Hub" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="glass-card premium-border border-white/10">
                            {locations.map((loc) => (
                              <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="report_type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70">Packet Type</FormLabel>
                        <Select onValueChange={(v) => {
                          if (!v) return;
                          field.onChange(v);
                          setSelectedType(v);
                        }} defaultValue={field.value} value={field.value}>
                          <FormControl>
                            <SelectTrigger className="bg-background/70 dark:bg-black/35 border-white/20 h-11 rounded-xl shadow-inner shadow-black/20">
                              <SelectValue placeholder="Report Type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="glass-card premium-border border-white/10">
                            {REPORT_TYPES.filter(type => session?.user?.role !== "employee" || type.value === "work_report").map((type) => (
                              <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70">Intelligence Summary</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Brief overview of the current status or incident..."
                          className="min-h-[100px] resize-none bg-background/70 dark:bg-black/35 border-white/20 focus:border-primary/60 rounded-xl shadow-inner shadow-black/20"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <TabsContent value="work_report" className="space-y-4 m-0">
                  <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-bottom-2">
                    <FormField
                      control={form.control}
                      name="completed_work"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between">
                            <FormLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70">Work Completed / Objectives</FormLabel>
                            <Button 
                              type="button" 
                              variant="ghost" 
                              size="sm" 
                              onClick={handleAutoFillTasks}
                              disabled={isFetchingTasks}
                              className="h-6 px-2 text-[10px] bg-primary/10 text-primary hover:bg-primary/20 rounded"
                            >
                              {isFetchingTasks ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Plus className="h-3 w-3 mr-1" />}
                              Auto-fill Tasks
                            </Button>
                          </div>
                          <FormControl>
                            <Textarea placeholder="What was accomplished today? (Auto-fill pulls completed tasks)" className="min-h-[80px] bg-background/70 dark:bg-black/35 border-white/20 rounded-xl shadow-inner shadow-black/20" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="pending_work"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70">Remaining Work</FormLabel>
                          <FormControl>
                            <Textarea placeholder="What tasks are still in progress or planned for next?" className="min-h-[80px] bg-background/70 dark:bg-black/35 border-white/20 rounded-xl shadow-inner shadow-black/20" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="blockers"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70">Blockers / Challenges</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Any issues encountered? (Reporting blockers auto-creates a manager task)" className="min-h-[80px] bg-background/70 dark:bg-black/35 border-white/20 rounded-xl shadow-inner shadow-black/20" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="facility_audit" className="space-y-4 m-0 animate-in fade-in slide-in-from-bottom-2">
                  <div className="grid grid-cols-2 gap-4 border border-white/15 p-4 rounded-2xl bg-background/40 dark:bg-black/20">
                    <FormField
                      control={form.control}
                      name="cleanliness"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70">Cleanliness Score (1-5)</FormLabel>
                          <FormControl>
                            <Input type="number" min="1" max="5" className="bg-background/70 dark:bg-black/35 border-white/20 rounded-xl shadow-inner shadow-black/20" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="hvac_status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70">HVAC Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-background/70 dark:bg-black/35 border-white/20 rounded-xl shadow-inner shadow-black/20">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="glass-card premium-border border-white/10">
                              <SelectItem value="working">Working Perfectly</SelectItem>
                              <SelectItem value="issues">Minor Issues</SelectItem>
                              <SelectItem value="broken">Down / Broken</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="inventory_check" className="space-y-4 m-0 animate-in fade-in slide-in-from-bottom-2">
                   <div className="grid grid-cols-2 gap-4 border border-white/15 p-4 rounded-2xl bg-background/40 dark:bg-black/20">
                     {["coffee", "tea", "stationery", "paper"].map((item) => (
                        <FormField
                          key={item}
                          control={form.control}
                          name={`stock_${item}` as any}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70">{item} Levels</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="bg-background/70 dark:bg-black/35 border-white/20 rounded-xl capitalize shadow-inner shadow-black/20">
                                    <SelectValue />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent className="glass-card premium-border border-white/10">
                                  <SelectItem value="full">Full Stock</SelectItem>
                                  <SelectItem value="ok">Adequate</SelectItem>
                                  <SelectItem value="low">Low - Reorder</SelectItem>
                                  <SelectItem value="out">Out of Stock</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormItem>
                          )}
                        />
                     ))}
                   </div>
                </TabsContent>

                <TabsContent value="community_incident" className="space-y-4 m-0 animate-in fade-in slide-in-from-bottom-2">
                  <div className="grid gap-4 border border-destructive/20 p-4 rounded-2xl bg-destructive/5">
                    <FormField
                      control={form.control}
                      name="incident_parties"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] uppercase font-black tracking-widest text-destructive/70">Parties Involved</FormLabel>
                          <FormControl>
                            <Input placeholder="Member names or companies..." className="bg-background/70 dark:bg-black/35 border-destructive/40 rounded-xl shadow-inner shadow-black/20" {...field} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="incident_resolution"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] uppercase font-black tracking-widest text-destructive/70">Current Status</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="bg-background/70 dark:bg-black/35 border-destructive/40 rounded-xl shadow-inner shadow-black/20">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="glass-card premium-border border-white/10">
                              <SelectItem value="resolved">Resolved On-Site</SelectItem>
                              <SelectItem value="pending">Pending Follow-up</SelectItem>
                              <SelectItem value="escalated">Escalated to Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                  </div>
                </TabsContent>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground/70 block">Visual Evidence / Proof</label>
                  <FileUploadField
                    bucket="report-attachments"
                    label="Capture Proof (Photos/Docs)"
                    accept="image/*,.pdf,.doc,.docx"
                    entityType="report"
                    onUploaded={(file) => setAttachments((prev) => [...prev, file])}
                    className="rounded-xl [&>button]:bg-background/70 [&>button]:dark:bg-black/35 [&>button]:border-dashed [&>button]:border-white/20 [&>button]:text-muted-foreground [&>button]:hover:bg-background/85 [&>button]:hover:dark:bg-black/45 [&>button]:hover:text-foreground"
                  />
                  {attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {attachments.map((file, idx) => (
                        <Badge key={idx} variant="secondary" className="bg-primary/10 text-primary border-primary/20 gap-1 rounded-lg py-1">
                           <CheckCircle2 className="h-3 w-3" /> {file.fileName}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Tabs>

            <DialogFooter className="gap-2 sm:gap-0 pt-4 bg-transparent border-t border-white/10 mt-6">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={() => setOpen(false)}
                className="rounded-xl text-muted-foreground hover:text-foreground hover:bg-white/5"
              >
                Abort Mission
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting} 
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest rounded-xl px-8 shadow-lg shadow-primary/20"
              >
                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                Submit Report
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
