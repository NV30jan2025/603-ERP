"use client";

import { useState } from "react";
import { 
  Check, 
  X, 
  Clock, 
  MapPin, 
  User, 
  AlertTriangle,
  FileSearch,
  Filter,
  ArrowRight
} from "lucide-react";
import { format } from "date-fns";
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
import { toast } from "sonner";
import { updateAttendanceStatus } from "@/app/actions/attendance";
import { usePermission } from "@/hooks/use-permission";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import type { AttendanceStatus } from "@/types";

interface AttendanceReviewProps {
  initialRecords: any[];
}

export function AttendanceReview({ initialRecords }: AttendanceReviewProps) {
  const [records, setRecords] = useState(initialRecords);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [reviewStatus, setReviewStatus] = useState<AttendanceStatus>("present");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { can } = usePermission();

  const handleReview = async () => {
    if (!selectedRecord) return;
    setIsSubmitting(true);
    
    try {
      await updateAttendanceStatus(selectedRecord.id, reviewStatus, note);
      toast.success(`Attendance marked as ${reviewStatus}`);
      setIsReviewOpen(false);
      setNote("");
      // In a real app, re-fetch or update local state
    } catch (error: any) {
      toast.error(error.message || "Failed to update attendance");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "user.name",
      header: "Employee",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-full bg-muted flex items-center justify-center">
            <User className="size-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-medium">{row.original.user?.name}</span>
            <span className="text-xs text-muted-foreground">{format(new Date(row.original.date), "MMM d, yyyy")}</span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "check_in",
      header: "Check In/Out",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-[10px] h-5 bg-emerald-50 text-emerald-700 border-emerald-200">
              IN: {row.original.check_in ? format(new Date(`2000-01-01T${row.original.check_in}`), "hh:mm a") : "--:--"}
            </Badge>
            <ArrowRight className="size-3 text-muted-foreground" />
            <Badge variant="outline" className="font-mono text-[10px] h-5 bg-orange-50 text-orange-700 border-orange-200">
              OUT: {row.original.check_out ? format(new Date(`2000-01-01T${row.original.check_out}`), "hh:mm a") : "--:--"}
            </Badge>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "location",
      header: "Metadata",
      cell: ({ row }) => {
        const hasFlag = row.original.flags && row.original.flags.length > 0;
        return (
          <div className="flex items-center gap-2">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center text-muted-foreground hover:text-foreground cursor-help">
                    <MapPin className="size-3 mr-1" />
                    <span className="text-xs">GPS</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Check-in location: {row.original.metadata?.location || "Main Office"}</p>
                  <p className="text-[10px]">Device: {row.original.metadata?.device || "Mobile App"}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>

            {hasFlag && (
              <Badge variant="secondary" className="h-5 bg-red-100 text-red-700 border-red-200 hover:bg-red-200">
                <AlertTriangle className="size-3 mr-1" /> Flagged
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} dot />,
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const record = row.original;
        const canReview = can("attendance:approve") && record.status === "pending";

        return (
          <div className="flex items-center justify-end gap-2">
            {canReview ? (
              <>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="h-8 w-8 p-0 text-emerald-600"
                  onClick={() => {
                    setSelectedRecord(record);
                    setReviewStatus("present");
                    setIsReviewOpen(true);
                  }}
                >
                  <Check className="size-4" />
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="h-8 w-8 p-0 text-destructive"
                  onClick={() => {
                    setSelectedRecord(record);
                    setReviewStatus("absent");
                    setIsReviewOpen(true);
                  }}
                >
                  <X className="size-4" />
                </Button>
              </>
            ) : (
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <FileSearch className="size-4" />
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Attendance Review</h2>
          <p className="text-muted-foreground">Verify daily check-ins and handle flagged entries.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Filter className="size-4 mr-2" /> Filter
          </Button>
          <Button size="sm">
            Export Logs
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "Pending Review", value: "12", color: "text-amber-600", icon: Clock },
          { label: "Flagged Today", value: "3", color: "text-red-600", icon: AlertTriangle },
          { label: "On Time Rate", value: "94%", color: "text-emerald-600", icon: Check },
          { label: "Total Headcount", value: "48", color: "text-primary", icon: User },
        ].map((stat, i) => (
          <div key={i} className="p-4 rounded-xl border bg-card shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground">{stat.label}</span>
              <stat.icon className="size-4 text-muted-foreground" />
            </div>
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
          </div>
        ))}
      </div>

      <DataTable 
        columns={columns} 
        data={records} 
        searchKey="status" 
        searchPlaceholder="Search by status..."
      />

      {/* Review Dialog */}
      <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Verify Attendance</DialogTitle>
            <DialogDescription>
              Mark {selectedRecord?.user?.name}'s attendance for {selectedRecord && format(new Date(selectedRecord.date), "MMM d, yyyy")}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="flex flex-col gap-2 p-3 bg-muted/30 rounded-lg border">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Log Type:</span>
                <span className="font-medium capitalize">{selectedRecord?.status}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Check-in:</span>
                <span className="font-mono text-emerald-600">
                  {selectedRecord?.check_in || "--:--"}
                </span>
              </div>
              {selectedRecord?.flags?.length > 0 && (
                <div className="mt-2 p-2 bg-red-50 text-red-700 text-xs rounded border border-red-100 flex gap-2">
                  <AlertTriangle className="size-4 shrink-0" />
                  <span>{selectedRecord.flags[0].reason}</span>
                </div>
              )}
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="reviewNote">Admin Note (Optional)</Label>
              <Textarea 
                id="reviewNote" 
                placeholder="e.g., Late arrival due to transport strike" 
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setIsReviewOpen(false)}>Cancel</Button>
            <Button 
              variant={reviewStatus === "present" ? "default" : "destructive"}
              onClick={handleReview}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Updating..." : (reviewStatus === "present" ? "Mark Present" : "Mark Absent")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
