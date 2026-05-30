"use client";

import { useState, useEffect } from "react";
import { 
  Calendar, 
  Plus, 
  CheckCircle, 
  XCircle, 
  Clock,
  User,
  Info,
  CalendarDays
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { submitLeaveRequest, reviewLeaveRequest } from "@/app/actions/hr";
import { PermissionGate } from "@/components/shared/permission-gate";
import { usePermission } from "@/hooks/use-permission";
import type { ColumnDef } from "@tanstack/react-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface LeaveManagementProps {
  initialLeaves: any[];
  onSuccess?: () => void;
}

export function LeaveManagement({ initialLeaves, onSuccess }: LeaveManagementProps) {
  const [leaves, setLeaves] = useState(initialLeaves);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState<any>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<string>("me");
  const [reviewStatus, setReviewStatus] = useState<string>("approved");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { can, role } = usePermission();
  
  useEffect(() => {
    setLeaves(initialLeaves);
  }, [initialLeaves]);

  const handleRequest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    const formData = new FormData(e.currentTarget);
    const startDate = formData.get("startDate") as string;
    const endDate = formData.get("endDate") as string;
    
    const totalDays = differenceInDays(new Date(endDate), new Date(startDate)) + 1;

    try {
      await submitLeaveRequest({
        leave_type: formData.get("type") as string,
        start_date: startDate,
        end_date: endDate,
        total_days: totalDays,
        reason: formData.get("reason") as string,
        userId: selectedEmployee === "me" ? undefined : selectedEmployee
      });
      toast.success("Leave request submitted successfully");
      setIsRequestOpen(false);
      if (onSuccess) onSuccess();
    } catch (error: any) {
      toast.error(error.message || "Failed to submit request");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReview = async () => {
    if (!selectedLeave) return;
    setIsSubmitting(true);
    
    try {
      await reviewLeaveRequest(selectedLeave.id, reviewStatus, reason);
      toast.success(`Leave request ${reviewStatus} successfully`);
      setIsReviewOpen(false);
      if (onSuccess) onSuccess();
      setReason("");
    } catch (error: any) {
      toast.error(error.message || "Failed to review leave");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    {
      id: "employee_name",
      accessorKey: "user.name",
      header: "Employee",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-full bg-muted flex items-center justify-center">
            <User className="size-4" />
          </div>
          <div className="flex flex-col">
            <span className="font-medium">{row.original.user?.name}</span>
            <span className="text-xs text-muted-foreground capitalize">{row.original.leave_type} Leave</span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "start_date",
      header: "Duration",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-1 text-sm">
            <span className="font-medium">{format(new Date(row.original.start_date), "MMM d")}</span>
            <span className="text-muted-foreground">-</span>
            <span className="font-medium">{format(new Date(row.original.end_date), "MMM d, yyyy")}</span>
          </div>
          <span className="text-xs text-muted-foreground">{row.original.total_days} days</span>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} dot />,
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const leave = row.original;
        const canReview = can("leaves:approve") && leave.status === "pending";

        return (
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => {
              setSelectedLeave(leave);
              // Show details logic
            }}>
              <Info className="size-4" />
            </Button>
            
            {canReview && (
              <div className="flex items-center gap-1">
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="h-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                  onClick={() => {
                    setSelectedLeave(leave);
                    setReviewStatus("approved");
                    setIsReviewOpen(true);
                  }}
                >
                  <CheckCircle className="size-4 mr-1" /> Approve
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="h-8 text-destructive hover:text-destructive hover:bg-red-50"
                  onClick={() => {
                    setSelectedLeave(leave);
                    setReviewStatus("rejected");
                    setIsReviewOpen(true);
                  }}
                >
                  <XCircle className="size-4 mr-1" /> Reject
                </Button>
              </div>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Leave Management</h2>
          <p className="text-muted-foreground">Track and manage employee leave requests.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            onClick={onSuccess}
            className="rounded-xl border-white/10 bg-white/5 font-black text-[10px] uppercase tracking-widest h-10 px-4 hover:bg-white/10 active:scale-95 transition-all"
          >
            Refresh
          </Button>
          <Button className="bg-primary hover:bg-primary/90 shadow-lg active:scale-95 transition-all" onClick={() => setIsRequestOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> Request Leave
          </Button>
        </div>
      </div>

      <DataTable 
        columns={columns} 
        data={leaves} 
        searchKey="employee_name" 
        searchPlaceholder="Search by employee name..."
      />

      {/* Request Leave Dialog */}
      <Dialog open={isRequestOpen} onOpenChange={setIsRequestOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>New Leave Request</DialogTitle>
            <DialogDescription>
              Submit a request for your upcoming leave.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRequest}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="type">Leave Type</Label>
                <Select name="type" defaultValue="casual">
                  <SelectTrigger>
                    <SelectValue placeholder="Select leave type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="casual">Casual Leave</SelectItem>
                    <SelectItem value="sick">Sick Leave</SelectItem>
                    <SelectItem value="earned">Earned Leave</SelectItem>
                    <SelectItem value="paid">Paid Leave</SelectItem>
                    <SelectItem value="unpaid">Unpaid Leave</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input id="startDate" name="startDate" type="date" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="endDate">End Date</Label>
                  <Input id="endDate" name="endDate" type="date" required />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="reason">Reason</Label>
                <Textarea id="reason" name="reason" placeholder="Briefly explain the reason for your leave" required />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsRequestOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Request"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Review Dialog */}
      <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{reviewStatus === "approved" ? "Approve Leave" : "Reject Leave"}</DialogTitle>
            <DialogDescription>
              {reviewStatus === "approved" 
                ? "Confirm this leave request for the employee." 
                : "Provide a reason for rejecting this leave request."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="flex items-center gap-4 p-3 bg-muted/30 rounded-lg border border-border/40">
              <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <CalendarDays className="size-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-medium">{selectedLeave?.user?.name}</span>
                <span className="text-xs text-muted-foreground">
                  {selectedLeave?.total_days} days ({selectedLeave?.leave_type})
                </span>
              </div>
            </div>
            {reviewStatus === "rejected" && (
              <div className="grid gap-2">
                <Label htmlFor="reviewReason">Reason</Label>
                <Textarea 
                  id="reviewReason" 
                  placeholder="e.g., Team already has 2 people on leave" 
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsReviewOpen(false)}>Cancel</Button>
            <Button 
              variant={reviewStatus === "approved" ? "default" : "destructive"}
              onClick={handleReview}
              disabled={isSubmitting || (reviewStatus === "rejected" && !reason)}
            >
              {isSubmitting ? "Processing..." : (reviewStatus === "approved" ? "Confirm Approval" : "Reject Request")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
