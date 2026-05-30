"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  FileText, 
  CreditCard, 
  TrendingUp, 
  ShieldCheck, 
  Plus, 
  Download,
  Filter,
  Activity,
  ArrowUpRight,
  Wallet
} from "lucide-react";
import { getInvoices } from "@/app/actions/payments";
import { InvoiceList } from "@/components/dashboard/finance/invoice-list";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { LoadingTable } from "@/components/shared/loading-skeletons";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useRealtime } from "@/hooks/use-realtime";

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadInvoices = useCallback(async () => {
    try {
      const data = await getInvoices();
      setInvoices(data || []);
    } catch (error) {
      console.error("Failed to load invoices:", error);
      toast.error("Failed to load invoices data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
  }, [loadInvoices]);

  // Real-time synchronization
  useRealtime({
    table: "invoices",
    onData: () => loadInvoices(),
  });

  // Calculate stats
  const stats = {
    total: invoices.reduce((acc, inv) => acc + inv.total_amount, 0),
    count: invoices.length,
    pending: invoices.filter(i => i.status === 'pending' || i.status === 'draft').length,
    paid: invoices.filter(i => i.status === 'paid').length,
  };

  return (
    <PermissionGate permission="invoices:read" fallback={<AccessDenied />}>
      <div className="space-y-10 max-w-[1600px] mx-auto pb-20 px-4 sm:px-8">
        
        {/* Cinematic Header Section */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-indigo-500/20 rounded-[2rem] blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-8 animate-in fade-in slide-in-from-top-6 duration-1000">
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.3em] backdrop-blur-md">
                  Financial Intelligence Unit
                </Badge>
              </div>
              <h1 className="text-5xl font-black tracking-tighter text-white sm:text-7xl leading-[0.9]">
                Billing <span className="text-gradient">Control</span>
              </h1>
              <p className="text-muted-foreground/60 text-lg font-medium max-w-2xl leading-relaxed">
                Comprehensive oversight of revenue streams, client billing cycles, and automated financial reconciliation protocols.
              </p>
            </div>
            
            <div className="flex items-center gap-3 shrink-0">
               <Button variant="outline" size="lg" className="glass h-14 px-8 rounded-2xl gap-2 font-black text-xs uppercase tracking-widest border-white/10 hover:bg-white/5 transition-all active:scale-95">
                 <Download className="h-4 w-4" />
                 Export Ledger
               </Button>
            </div>
          </div>
        </div>

        {/* Intelligence Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-150">
          <div className="glass-card premium-border p-8 flex items-center justify-between group overflow-hidden relative card-hover bg-white/[0.02]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <Wallet className="h-24 w-24 text-primary -mr-8 -mt-8 rotate-12" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-primary uppercase tracking-[0.25em]">Total Revenue</p>
              <div className="flex items-baseline gap-2">
                <h3 className="text-3xl font-black tracking-tighter text-white">
                  ₹{new Intl.NumberFormat().format(stats.total)}
                </h3>
              </div>
              <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">Gross Managed Volume</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center relative z-10 shadow-2xl transition-all duration-700 group-hover:bg-primary group-hover:rotate-6">
              <TrendingUp className="h-7 w-7 text-primary group-hover:text-white" />
            </div>
          </div>
          
          <div className="glass-card premium-border p-8 flex items-center justify-between group overflow-hidden relative card-hover bg-white/[0.02]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <Activity className="h-24 w-24 text-indigo-500 -mr-8 -mt-8 -rotate-12" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.25em]">Active Invoices</p>
              <h3 className="text-5xl font-black tracking-tighter text-white">{stats.count}</h3>
              <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">Total Issued Units</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center relative z-10 shadow-2xl transition-all duration-700 group-hover:bg-indigo-500 group-hover:-rotate-6">
              <FileText className="h-7 w-7 text-indigo-400 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card premium-border p-8 flex items-center justify-between group overflow-hidden relative card-hover bg-white/[0.02]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <CreditCard className="h-24 w-24 text-amber-500 -mr-8 -mt-8 rotate-12" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.25em]">Outstanding</p>
              <h3 className="text-5xl font-black tracking-tighter text-white">{stats.pending}</h3>
              <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">Awaiting Liquidity</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-amber-500/10 flex items-center justify-center relative z-10 shadow-2xl transition-all duration-700 group-hover:bg-amber-500 group-hover:scale-110">
              <ArrowUpRight className="h-7 w-7 text-amber-500 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card premium-border p-8 flex flex-col justify-center gap-3 group relative overflow-hidden bg-primary/5">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">Financial Health</span>
            </div>
            <p className="text-[11px] font-bold text-white/70 leading-relaxed uppercase tracking-wider">
              Verification protocol active. All transactions audited against the unified ledger system.
            </p>
          </div>
        </div>

        {/* Invoice List Section */}
        <div className="animate-in fade-in slide-in-from-bottom-10 duration-1000 delay-300">
          {isLoading ? (
            <div className="space-y-4">
              <LoadingTable />
            </div>
          ) : (
            <InvoiceList initialInvoices={invoices} />
          )}
        </div>

        {/* Security Footer */}
        <div className="mt-20 pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8 opacity-40 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-700">
          <div className="flex items-center gap-6">
            <div className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white">Fiscal Integrity Protocol</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">End-to-end encryption for all financial telemetry</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="border-white/10 text-[9px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full">
              Real-time Sync: Active
            </Badge>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
