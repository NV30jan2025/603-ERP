"use client";

import { useSession } from "@/components/auth-provider";
import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { hasPermission } from "@/lib/auth/permissions";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { getPayrollRecords, getPayrollStats, addPayrollAdjustment, updatePayrollStatus } from "@/app/actions/payroll";
import { toast } from "sonner";
import type { UserRole } from "@/types";
import {
  CreditCard,
  Plus,
  Search,
  Calendar,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2,
  Wallet,
  ChevronRight,
  User,
  FileText,
  RefreshCw,
  SlidersHorizontal,
  Coins,
  Percent
} from "lucide-react";

const STATUS_MAP: Record<string, { color: string; label: string }> = {
  calculated: { color: "bg-slate-500/10 text-slate-400 border-slate-500/20", label: "Calculated" },
  reviewed: { color: "bg-blue-500/10 text-blue-400 border-blue-500/20", label: "Reviewed" },
  approved: { color: "bg-amber-500/10 text-amber-400 border-amber-500/20", label: "Approved" },
  paid: { color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20", label: "Paid" },
};

export default function PayrollPage() {
  const { data: session } = useSession();
  const role = (session?.user?.role ?? "employee") as UserRole;
  const [records, setRecords] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  
  // Adjustment dialog state
  const [selectedPayrollId, setSelectedPayrollId] = useState<string | null>(null);
  const [showAdjustmentDialog, setShowAdjustmentDialog] = useState(false);
  const [adjustmentForm, setAdjustmentForm] = useState({
    type: 'bonus' as 'bonus' | 'deduction' | 'reimbursement' | 'advance' | 'tax' | 'insurance' | 'provident_fund' | 'other',
    category: "",
    amount: "",
    description: ""
  });
  
  // Status update / approval dialog state
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [statusForm, setStatusForm] = useState({
    id: "",
    status: "",
    notes: ""
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const filters = statusFilter !== "all" ? { status: statusFilter } : undefined;
      const [rec, st] = await Promise.all([
        getPayrollRecords(filters),
        getPayrollStats()
      ]);
      setRecords(rec || []);
      setStats(st);
    } catch (e: any) {
      console.error(e);
      toast.error("Failed to synchronize payroll data: " + e.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPayrollId) return;
    
    if (!adjustmentForm.category || !adjustmentForm.amount) {
      toast.error("Category and Amount are required.");
      return;
    }

    try {
      await addPayrollAdjustment({
        payroll_id: selectedPayrollId,
        type: adjustmentForm.type,
        category: adjustmentForm.category,
        amount: parseFloat(adjustmentForm.amount),
        description: adjustmentForm.description
      });
      
      toast.success("Payroll adjustment added successfully!");
      setShowAdjustmentDialog(false);
      setAdjustmentForm({
        type: 'bonus',
        category: "",
        amount: "",
        description: ""
      });
      loadData();
    } catch (error: any) {
      toast.error("Failed to add adjustment: " + error.message);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!statusForm.id || !statusForm.status) return;

    try {
      await updatePayrollStatus(statusForm.id, statusForm.status, statusForm.notes);
      toast.success(`Payroll status updated to ${statusForm.status}`);
      setShowStatusDialog(false);
      setStatusForm({ id: "", status: "", notes: "" });
      loadData();
    } catch (error: any) {
      toast.error("Failed to update status: " + error.message);
    }
  };

  const openAdjustmentDialog = (payrollId: string) => {
    setSelectedPayrollId(payrollId);
    setShowAdjustmentDialog(true);
  };

  const openStatusDialog = (payrollId: string, currentStatus: string) => {
    setStatusForm({
      id: payrollId,
      status: currentStatus,
      notes: ""
    });
    setShowStatusDialog(true);
  };

  const formatPeriod = (startStr: string, endStr: string) => {
    try {
      const options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' };
      const start = new Date(startStr);
      return start.toLocaleDateString('en-US', options);
    } catch (e) {
      return startStr;
    }
  };

  const formatCurrency = (val: any) => {
    const num = Number(val || 0);
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(num);
  };

  const filteredRecords = records.filter(r => {
    const searchLower = search.toLowerCase();
    const employeeName = r.user?.full_name?.toLowerCase() || "";
    const employeeEmail = r.user?.email?.toLowerCase() || "";
    const employeeRole = r.user?.role?.toLowerCase() || "";
    
    return employeeName.includes(searchLower) || 
           employeeEmail.includes(searchLower) ||
           employeeRole.includes(searchLower);
  });

  return (
    <PermissionGate permission="payroll:read" fallback={<AccessDenied />}>
      <div className="space-y-8 max-w-[1600px] mx-auto pb-20">
      {/* Header */}
      <div className="relative pt-4">
        <div className="absolute -top-20 -left-20 h-72 w-72 bg-emerald-500/10 rounded-full blur-[100px] animate-pulse" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-emerald-500/20 flex items-center justify-center border border-emerald-500/20">
                <Wallet className="h-5 w-5 text-emerald-400" />
              </div>
              <Badge variant="outline" className="bg-emerald-500/5 text-emerald-400 border-emerald-500/20 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">Enterprise Ledger</Badge>
            </div>
            <h1 className="text-4xl md:text-5xl font-[1000] tracking-tighter">Payroll Management</h1>
            <p className="text-muted-foreground/70 text-lg">Process payouts, apply financial adjustments, and view earnings</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={loadData} className="h-12 w-12 rounded-2xl bg-white/5 border-white/10 hover:bg-white/10 hover:border-primary/30 transition-all group">
              <RefreshCw className="h-5 w-5 group-hover:rotate-180 transition-transform duration-700" />
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Net Payout", value: formatCurrency(stats.totalPayout), icon: Coins, color: "bg-emerald-500/10 text-emerald-400" },
            { label: "Pending Approvals", value: stats.pendingApprovals, icon: Clock, color: "bg-amber-500/10 text-amber-400" },
            { label: "Processed Payouts", value: stats.processedCount, icon: CheckCircle2, color: "bg-blue-500/10 text-blue-400" },
            { label: "Total Records", value: stats.totalRecords, icon: FileText, color: "bg-indigo-500/10 text-indigo-400" },
          ].map(s => (
            <Card key={s.label} className="glass-card premium-border">
              <CardContent className="p-6 flex items-center gap-4">
                <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center border", s.color, s.color.includes("emerald") ? "border-emerald-500/20" : s.color.includes("amber") ? "border-amber-500/20" : s.color.includes("blue") ? "border-blue-500/20" : "border-indigo-500/20")}>
                  <s.icon className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-2xl font-[1000] tracking-tight">{s.value}</p>
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 mt-0.5">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row justify-between items-center gap-4 bg-white/[0.02] border border-white/10 p-4 rounded-3xl backdrop-blur-3xl shadow-xl">
        <div className="relative flex-1 w-full lg:max-w-md group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input 
            placeholder="Search by employee name or role..." 
            className="pl-10 h-11 bg-background/40 border-white/10 focus:border-primary/50 focus:ring-primary/10 rounded-2xl text-sm font-medium transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Status:</span>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-11 min-w-[150px] rounded-2xl border-white/10 bg-white/5 hover:bg-white/10 font-bold text-xs uppercase tracking-wider">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent className="glass border-white/10">
              <SelectItem value="all" className="font-bold text-xs">ALL STATUSES</SelectItem>
              <SelectItem value="calculated" className="font-bold text-xs">CALCULATED</SelectItem>
              <SelectItem value="reviewed" className="font-bold text-xs">REVIEWED</SelectItem>
              <SelectItem value="approved" className="font-bold text-xs">APPROVED</SelectItem>
              <SelectItem value="paid" className="font-bold text-xs">PAID</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Main Records Table */}
      <Card className="glass-card premium-border rounded-[2.5rem] overflow-hidden">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 rounded-xl w-full" />
              ))}
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-24 text-center">
              <Coins className="h-16 w-16 text-muted-foreground/20 mx-auto mb-4 animate-bounce" />
              <h3 className="text-xl font-black text-white uppercase tracking-tighter">No Payroll Records Found</h3>
              <p className="text-sm text-muted-foreground/60 mt-1 max-w-xs mx-auto">Either no payroll has been calculated yet or filters excluded all listings.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-white/[0.02]">
                  <TableRow className="border-white/5 hover:bg-transparent">
                    <TableHead className="pl-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">Employee</TableHead>
                    <TableHead className="py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest">Period</TableHead>
                    <TableHead className="py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest text-right">Base Salary</TableHead>
                    <TableHead className="py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest text-right text-emerald-400">Additions</TableHead>
                    <TableHead className="py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest text-right text-rose-400">Deductions</TableHead>
                    <TableHead className="py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest text-right">Net Pay</TableHead>
                    <TableHead className="py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest text-center">Status</TableHead>
                    {hasPermission(role, "payroll:update") && (
                      <TableHead className="pr-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-widest text-right">Actions</TableHead>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.map((rec) => (
                    <TableRow key={rec.id} className="border-white/5 hover:bg-white/[0.02] group transition-all duration-200">
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black shadow-inner">
                            {rec.user?.full_name?.[0]?.toUpperCase() ?? "E"}
                          </div>
                          <div>
                            <p className="font-black text-white text-sm leading-tight">{rec.user?.full_name || "N/A"}</p>
                            <p className="text-[10px] text-muted-foreground uppercase font-black tracking-widest mt-0.5">{rec.user?.role || "Employee"}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 font-bold text-sm text-white/90">
                        {formatPeriod(rec.period_start, rec.period_end)}
                      </TableCell>
                      <TableCell className="py-4 text-right font-semibold text-sm">
                        {formatCurrency(rec.base_salary)}
                      </TableCell>
                      <TableCell className="py-4 text-right font-semibold text-sm text-emerald-400">
                        +{formatCurrency(rec.total_additions)}
                      </TableCell>
                      <TableCell className="py-4 text-right font-semibold text-sm text-rose-400">
                        -{formatCurrency(rec.total_deductions)}
                      </TableCell>
                      <TableCell className="py-4 text-right font-black text-sm text-white">
                        {formatCurrency(rec.net_pay)}
                      </TableCell>
                      <TableCell className="py-4 text-center">
                        <Badge variant="outline" className={cn("text-[10px] h-6 px-2.5 font-black uppercase tracking-widest", STATUS_MAP[rec.status]?.color)}>
                          {STATUS_MAP[rec.status]?.label || rec.status}
                        </Badge>
                      </TableCell>
                      {hasPermission(role, "payroll:update") && (
                        <TableCell className="pr-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => openAdjustmentDialog(rec.id)}
                              className="h-8 rounded-xl text-[10px] font-black uppercase tracking-widest border-white/10 bg-white/5 hover:bg-white/10 text-emerald-400 hover:text-emerald-300"
                            >
                              <Plus className="h-3 w-3 mr-1" />
                              Adj
                            </Button>
                            
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => openStatusDialog(rec.id, rec.status)}
                              className="h-8 rounded-xl text-[10px] font-black uppercase tracking-widest border-white/10 bg-white/5 hover:bg-white/10"
                            >
                              Status
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Adjustments Dialog */}
      <Dialog open={showAdjustmentDialog} onOpenChange={setShowAdjustmentDialog}>
        <DialogContent className="sm:max-w-md glass border-white/10 p-0 overflow-hidden shadow-2xl">
          <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-2">
                <Coins className="h-6 w-6" /> Add Payroll Adjustment
              </DialogTitle>
              <DialogDescription className="text-white/80 font-medium">
                Adjust base salary calculations with bonuses, deductions, allowances or statutory items.
              </DialogDescription>
            </DialogHeader>
          </div>
          <form onSubmit={handleAddAdjustment} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Adjustment Type</Label>
              <Select 
                value={adjustmentForm.type} 
                onValueChange={(v: any) => setAdjustmentForm({ ...adjustmentForm, type: v })}
              >
                <SelectTrigger className="h-12 bg-white/5 border-white/10 focus:ring-primary/20 rounded-xl font-bold">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent className="glass border-white/10">
                  <SelectItem value="bonus" className="font-bold text-xs py-2 cursor-pointer">Bonus (+)</SelectItem>
                  <SelectItem value="reimbursement" className="font-bold text-xs py-2 cursor-pointer">Reimbursement (+)</SelectItem>
                  <SelectItem value="advance" className="font-bold text-xs py-2 cursor-pointer">Advance Payout (+)</SelectItem>
                  <SelectItem value="other" className="font-bold text-xs py-2 cursor-pointer">Other Addition (+)</SelectItem>
                  <SelectItem value="deduction" className="font-bold text-xs py-2 cursor-pointer">Deduction (-)</SelectItem>
                  <SelectItem value="tax" className="font-bold text-xs py-2 cursor-pointer">Tax / TDS (-)</SelectItem>
                  <SelectItem value="insurance" className="font-bold text-xs py-2 cursor-pointer">Insurance Prem. (-)</SelectItem>
                  <SelectItem value="provident_fund" className="font-bold text-xs py-2 cursor-pointer">Provident Fund (-)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Category / Label</Label>
              <Input 
                id="category"
                className="h-12 bg-white/5 border-white/10 rounded-xl font-bold"
                placeholder="e.g. Perf. Bonus, LTA, Loss of Pay"
                value={adjustmentForm.category}
                onChange={e => setAdjustmentForm({ ...adjustmentForm, category: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="amount" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Amount (₹)</Label>
              <Input 
                id="amount"
                type="number"
                min="0"
                step="0.01"
                className="h-12 bg-white/5 border-white/10 rounded-xl font-bold"
                placeholder="e.g. 5000"
                value={adjustmentForm.amount}
                onChange={e => setAdjustmentForm({ ...adjustmentForm, amount: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Description</Label>
              <Textarea 
                id="description"
                className="bg-white/5 border-white/10 rounded-xl font-medium text-xs min-h-[80px]"
                placeholder="Justification or specifics for this financial adjustments..."
                value={adjustmentForm.description}
                onChange={e => setAdjustmentForm({ ...adjustmentForm, description: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={() => setShowAdjustmentDialog(false)}
                className="h-11 rounded-xl font-bold uppercase text-[10px] tracking-widest"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                className="bg-emerald-600 hover:bg-emerald-500 text-white h-11 px-6 rounded-xl font-bold uppercase text-[10px] tracking-widest"
              >
                Apply Adjustment
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Status Update / Approval Dialog */}
      <Dialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <DialogContent className="sm:max-w-md glass border-white/10 p-0 overflow-hidden shadow-2xl">
          <div className="bg-gradient-to-r from-zinc-800 to-zinc-700 p-6 text-white">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black tracking-tight flex items-center gap-2">
                <SlidersHorizontal className="h-6 w-6" /> Shift Payroll Status
              </DialogTitle>
              <DialogDescription className="text-white/80 font-medium">
                Change status of this payroll record in the cascading verification pipeline.
              </DialogDescription>
            </DialogHeader>
          </div>
          <form onSubmit={handleUpdateStatus} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Target Status</Label>
              <Select 
                value={statusForm.status} 
                onValueChange={(v) => setStatusForm({ ...statusForm, status: v })}
              >
                <SelectTrigger className="h-12 bg-white/5 border-white/10 focus:ring-primary/20 rounded-xl font-bold">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent className="glass border-white/10">
                  <SelectItem value="calculated" className="font-bold text-xs py-2 cursor-pointer">CALCULATED (DRAFT)</SelectItem>
                  <SelectItem value="reviewed" className="font-bold text-xs py-2 cursor-pointer">REVIEWED (PENDING APPROVAL)</SelectItem>
                  {hasPermission(role, "payroll:approve") && (
                    <SelectItem value="approved" className="font-bold text-xs py-2 cursor-pointer text-amber-500">APPROVED (PENDING PAYOUT)</SelectItem>
                  )}
                  <SelectItem value="paid" className="font-bold text-xs py-2 cursor-pointer text-emerald-500">PAID (PROCESSED)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Internal Pipeline Notes</Label>
              <Textarea 
                id="notes"
                className="bg-white/5 border-white/10 rounded-xl font-medium text-xs min-h-[80px]"
                placeholder="Include details about verification, bank transfer IDs or adjustment remarks..."
                value={statusForm.notes}
                onChange={e => setStatusForm({ ...statusForm, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
              <Button 
                type="button" 
                variant="ghost" 
                onClick={() => setShowStatusDialog(false)}
                className="h-11 rounded-xl font-bold uppercase text-[10px] tracking-widest"
              >
                Discard
              </Button>
              <Button 
                type="submit" 
                className="bg-primary hover:bg-primary/90 text-primary-foreground h-11 px-6 rounded-xl font-bold uppercase text-[10px] tracking-widest"
              >
                Confirm Shift
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      </div>
    </PermissionGate>
  );
}
