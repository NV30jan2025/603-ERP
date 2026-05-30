"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  FileText, 
  Download, 
  Eye, 
  MoreHorizontal,
  Plus,
  Send,
  Trash2,
  BellRing,
  Activity,
  User,
  Calendar,
  IndianRupee,
  ShieldCheck,
  Search,
  Filter
} from "lucide-react";
import { format } from "date-fns";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PermissionGate } from "@/components/shared/permission-gate";
import { usePermission } from "@/hooks/use-permission";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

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
import { createInvoice, sendInvoiceReminder, getInvoices } from "@/app/actions/payments";
import { getClients } from "@/app/actions/clients";
import { InvoicePreview } from "./invoice-preview";
import { InvoiceEditor } from "./invoice-editor";
import { cn } from "@/lib/utils";
import { useRealtime } from "@/hooks/use-realtime";

interface InvoiceListProps {
  initialInvoices: any[];
}

export function InvoiceList({ initialInvoices }: InvoiceListProps) {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [clients, setClients] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [selectedInvoice, setSelectedInvoice] = useState<any>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const { role } = usePermission();
  const isAdmin = role === 'main_admin';

  const refreshInvoices = useCallback(async () => {
    const data = await getInvoices();
    setInvoices(data);
  }, []);

  // Real-time synchronization
  useRealtime({
    table: "invoices",
    onData: () => refreshInvoices(),
  });

  const fetchClients = async () => {
    const data = await getClients();
    setClients(data);
  };

  const handleCreateInvoice = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const formData = new FormData(e.currentTarget);
      await createInvoice(formData);
      toast.success("Invoice generated successfully");
      setIsCreateOpen(false);
      refreshInvoices();
    } catch (error: any) {
      toast.error(error.message || "Failed to generate invoice");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "invoice_number",
      header: "Registry ID",
      cell: ({ row }) => (
        <div className="flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-primary shadow-inner group-hover:scale-110 transition-transform">
            <FileText className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-mono font-black text-xs tracking-tighter text-white">
              {row.original.invoice_number}
            </span>
            <span className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">
              Digital Ledger Entry
            </span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "client.name",
      header: "Counterparty",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <User className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="flex flex-col">
            <span className="font-black text-xs text-white uppercase tracking-tight">
              {row.original.client?.name || row.original.client?.company_name || "Self"}
            </span>
            <span className="text-[10px] text-muted-foreground font-medium italic">
              {row.original.client?.company_name || "Internal Operational Unit"}
            </span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "total_amount",
      header: "Fiscal Volume",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <IndianRupee className="h-3 w-3 text-emerald-500" />
          <span className="font-black text-sm text-emerald-500 tracking-tighter">
            {new Intl.NumberFormat('en-IN').format(row.original.total_amount)}
          </span>
        </div>
      ),
    },
    {
      accessorKey: "due_date",
      header: "Maturity Date",
      cell: ({ row }) => {
        const date = new Date(row.original.due_date);
        const isOverdue = date < new Date() && row.original.status !== 'paid';
        return (
          <div className="flex items-center gap-2">
            <Calendar className={cn("h-3 w-3", isOverdue ? "text-rose-500" : "text-muted-foreground/40")} />
            <span className={cn("text-[11px] font-bold uppercase tracking-widest", isOverdue ? "text-rose-500" : "text-muted-foreground/80")}>
              {format(date, "MMM d, yyyy")}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Protocol Status",
      cell: ({ row }) => (
        <div className="flex items-center">
          <StatusBadge status={row.original.status} dot />
        </div>
      ),
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const invoice = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-10 w-10 p-0 rounded-xl hover:bg-white/5 transition-all">
                <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 glass-card premium-border p-2">
              <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-2 py-1.5">
                Operations
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-white/5" />
              <DropdownMenuItem 
                className="cursor-pointer rounded-lg font-bold text-xs gap-3 py-3"
                onClick={() => {
                  setSelectedInvoice(invoice);
                  setIsPreviewOpen(true);
                }}
              >
                <Eye className="h-4 w-4 text-primary" /> View Intelligence
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="cursor-pointer rounded-lg font-bold text-xs gap-3 py-3"
                onClick={() => {
                  toast.info("Downloading encrypted PDF...");
                }}
              >
                <Download className="h-4 w-4 text-indigo-400" /> Export PDF
              </DropdownMenuItem>
              
              <PermissionGate permission="invoices:update">
                <DropdownMenuSeparator className="bg-white/5" />
                {isAdmin && (
                  <DropdownMenuItem 
                    className="cursor-pointer rounded-lg font-bold text-xs gap-3 py-3"
                    onClick={() => {
                      setSelectedInvoice(invoice);
                      setIsEditorOpen(true);
                    }}
                  >
                    <FileText className="h-4 w-4 text-amber-500" /> Modify Parameters
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem 
                  className="cursor-pointer rounded-lg font-bold text-xs gap-3 py-3"
                  onClick={async () => {
                    try {
                      await sendInvoiceReminder(invoice.id);
                      toast.success("Reminder broadcasted successfully");
                    } catch (err: any) {
                      toast.error(err.message || "Broadcast failed");
                    }
                  }}
                >
                  <BellRing className="h-4 w-4 text-primary" /> Transmit Reminder
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer rounded-lg font-bold text-xs gap-3 py-3 text-rose-500 focus:text-rose-500 focus:bg-rose-500/10">
                  <Trash2 className="h-4 w-4" /> Purge Entry
                </DropdownMenuItem>
              </PermissionGate>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-2">
        <div className="flex items-center gap-4">
          <div className="h-12 w-1 bg-primary rounded-full shadow-[0_0_15px_rgba(var(--primary),0.6)]" />
          <div className="space-y-1">
            <h2 className="text-3xl font-black uppercase tracking-tighter text-white/90 leading-none">Fiscal Ledger</h2>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground/50">Unified Billing & Transaction Registry</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <PermissionGate permission="invoices:create">
            <Button 
              size="lg"
              className="primary-gradient h-12 px-8 rounded-2xl gap-3 font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-primary/20 border-t border-white/20 active:scale-95 transition-all"
              onClick={() => {
                fetchClients();
                setIsCreateOpen(true);
              }}
            >
              <Plus className="h-5 w-5" />
              Initialize Invoice
            </Button>
          </PermissionGate>
        </div>
      </div>

      <div className="glass-card premium-border bg-[#030712]/40 backdrop-blur-3xl shadow-2xl ring-1 ring-white/5 overflow-hidden">
        <DataTable 
          columns={columns} 
          data={invoices} 
          isLoading={false}
          searchKey="invoice_number"
          searchPlaceholder="Search invoice number..."
        />
      </div>

      {/* Generate Invoice Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[600px] glass-card border-white/20 shadow-2xl backdrop-blur-3xl overflow-hidden p-0">
          <div className="p-8 space-y-8">
            <DialogHeader className="space-y-3">
              <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20 shadow-inner">
                <Plus className="h-7 w-7 text-primary" />
              </div>
              <DialogTitle className="text-3xl font-black tracking-tighter">Initialize Fiscal Protocol</DialogTitle>
              <DialogDescription className="text-muted-foreground/70 font-medium text-lg leading-relaxed">
                Create a new billing unit and register it in the global ledger.
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleCreateInvoice} className="space-y-6">
              <div className="grid gap-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Target Counterparty</Label>
                    <Select name="client_id" required>
                      <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all">
                        <SelectValue placeholder="Select Identity" />
                      </SelectTrigger>
                      <SelectContent className="glass border-white/10">
                        {clients.map((client) => (
                          <SelectItem key={client.id} value={client.id} className="font-bold py-3">
                            {client.company_name || client.users?.full_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Fiscal Currency</Label>
                    <Select name="currency" defaultValue="INR">
                      <SelectTrigger className="h-12 bg-white/5 border-white/10 rounded-xl focus:ring-primary/20 transition-all">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="glass border-white/10">
                        <SelectItem value="INR" className="font-bold py-3">INR (₹)</SelectItem>
                        <SelectItem value="USD" className="font-bold py-3">USD ($)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Base Volume</Label>
                    <div className="relative">
                      <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/40" />
                      <Input id="amount" name="amount" type="number" step="0.01" required className="h-12 pl-10 bg-white/5 border-white/10 rounded-xl focus:border-primary/50 transition-all font-black text-sm" placeholder="0.00" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Regulatory Tax</Label>
                    <Input id="tax_amount" name="tax_amount" type="number" step="0.01" defaultValue="0" className="h-12 bg-white/5 border-white/10 rounded-xl focus:border-primary/50 transition-all font-black text-sm" placeholder="0.00" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Protocol Issuance</Label>
                    <Input id="issue_date" name="issue_date" type="date" required defaultValue={new Date().toISOString().split('T')[0]} className="h-12 bg-white/5 border-white/10 rounded-xl focus:border-primary/50 transition-all font-bold" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Liquidity Maturity</Label>
                    <Input id="due_date" name="due_date" type="date" required defaultValue={new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]} className="h-12 bg-white/5 border-white/10 rounded-xl focus:border-primary/50 transition-all font-bold" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground px-1">Transaction Brief</Label>
                  <Textarea id="description" name="description" className="bg-white/5 border-white/10 rounded-xl min-h-[100px] focus:ring-primary/20 transition-all resize-none p-4 text-xs font-medium" placeholder="Describe the operational value delivered..." />
                </div>
              </div>
              
              <div className="flex gap-4 pt-4">
                <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)} className="flex-1 h-14 rounded-2xl font-black text-[10px] uppercase tracking-widest border border-white/5 hover:bg-white/5">
                  Abort
                </Button>
                <Button type="submit" disabled={isSubmitting} className="flex-[2] h-14 rounded-2xl primary-gradient font-black text-[10px] uppercase tracking-[0.3em] shadow-xl shadow-primary/20 border-t border-white/20 active:scale-95 transition-all">
                  {isSubmitting ? "Transmitting..." : "Initialize Protocol"}
                </Button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
      
      <InvoicePreview 
        invoice={selectedInvoice} 
        isOpen={isPreviewOpen} 
        onOpenChange={setIsPreviewOpen} 
      />

      <InvoiceEditor
        invoice={selectedInvoice}
        isOpen={isEditorOpen}
        onOpenChange={setIsEditorOpen}
        onSuccess={refreshInvoices}
      />
    </div>
  );
}
