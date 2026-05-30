"use client";

import { useEffect, useState, useCallback } from "react";
import { 
  Package, 
  Plus, 
  MapPin, 
  Briefcase, 
  ShieldCheck, 
  Search, 
  Filter, 
  Download,
  Toolbox,
  AlertCircle,
  Activity,
  Archive,
  BarChart3,
  RefreshCw,
  IndianRupee,
  TrendingUp,
  Box,
  Monitor
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { DataTable } from "@/components/shared/data-table";
import { getAssets } from "@/app/actions/assets";
import { getColumns } from "./columns";
import { AssetDialog } from "./asset-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useRealtime } from "@/hooks/use-realtime";

export default function AssetsPage() {
  const [assets, setAssets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAssets = useCallback(async () => {
    try {
      const data = await getAssets();
      setAssets(data || []);
    } catch (error) {
      toast.error("Failed to synchronize asset data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  // Real-time synchronization
  useRealtime({
    table: "assets",
    onData: () => fetchAssets(),
  });

  const columns = getColumns(fetchAssets);

  // Computed Stats
  const stats = {
    total: assets.length,
    active: assets.filter(a => a.status === "active").length,
    maintenance: assets.filter(a => a.status === "maintenance").length,
    broken: assets.filter(a => a.status === "broken").length,
    totalValue: assets.reduce((acc, a) => acc + (Number(a.purchase_cost) || 0), 0),
  };

  return (
    <PermissionGate permission="assets:read" fallback={<AccessDenied />}>
      <div className="space-y-10 max-w-[1600px] mx-auto pb-20 px-4 sm:px-8">
        
        {/* Cinematic Header Section */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-indigo-500/20 rounded-[2rem] blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-8 animate-in fade-in slide-in-from-top-6 duration-1000">
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.3em] backdrop-blur-md">
                  Infrastructure & Logistics Unit
                </Badge>
              </div>
              <h1 className="text-5xl font-black tracking-tighter text-white sm:text-7xl leading-[0.9]">
                Asset <span className="text-gradient">Registry</span>
              </h1>
              <p className="text-muted-foreground/60 text-lg font-medium max-w-2xl leading-relaxed">
                Centralized telemetry and lifecycle orchestration for facility architecture, IT hardware, and operational resource deployments.
              </p>
            </div>
            
            <div className="flex items-center gap-3 shrink-0">
               <Button 
                variant="outline" 
                size="lg" 
                onClick={fetchAssets}
                className="glass h-14 px-8 rounded-2xl gap-2 font-black text-xs uppercase tracking-widest border-white/10 hover:bg-white/5 transition-all active:scale-95"
               >
                 <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
                 Sync Telemetry
               </Button>
               <PermissionGate permission="assets:create">
                 <AssetDialog 
                   onSuccess={fetchAssets} 
                   trigger={
                     <Button size="lg" className="primary-gradient h-14 px-8 rounded-2xl gap-3 font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-primary/20 border-t border-white/20 active:scale-95 transition-all">
                       <Plus className="h-5 w-5" />
                       Register Asset
                     </Button>
                   }
                 />
               </PermissionGate>
            </div>
          </div>
        </div>

        {/* Intelligence Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-150">
          <div className="glass-card premium-border p-8 flex items-center justify-between group overflow-hidden relative card-hover bg-white/[0.02]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <TrendingUp className="h-24 w-24 text-primary -mr-8 -mt-8 rotate-12" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-primary uppercase tracking-[0.25em]">Registry Valuation</p>
              <div className="flex items-baseline gap-2">
                <h3 className="text-3xl font-black tracking-tighter text-white">
                  ₹{new Intl.NumberFormat().format(stats.totalValue)}
                </h3>
              </div>
              <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">Cumulative Asset Capital</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center relative z-10 shadow-2xl transition-all duration-700 group-hover:bg-primary group-hover:rotate-6">
              <IndianRupee className="h-7 w-7 text-primary group-hover:text-white" />
            </div>
          </div>
          
          <div className="glass-card premium-border p-8 flex items-center justify-between group overflow-hidden relative card-hover bg-white/[0.02]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <Activity className="h-24 w-24 text-indigo-500 -mr-8 -mt-8 -rotate-12" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.25em]">Operational Units</p>
              <h3 className="text-5xl font-black tracking-tighter text-white">
                {stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0}%
              </h3>
              <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">{stats.active} / {stats.total} Active Matrix</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center relative z-10 shadow-2xl transition-all duration-700 group-hover:bg-indigo-500 group-hover:-rotate-6">
              <ShieldCheck className="h-7 w-7 text-indigo-400 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card premium-border p-8 flex items-center justify-between group overflow-hidden relative card-hover bg-white/[0.02]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <Toolbox className="h-24 w-24 text-amber-500 -mr-8 -mt-8 rotate-12" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.25em]">Maintenance Queue</p>
              <h3 className="text-5xl font-black tracking-tighter text-white">{stats.maintenance}</h3>
              <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">Pending Technical Service</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-amber-500/10 flex items-center justify-center relative z-10 shadow-2xl transition-all duration-700 group-hover:bg-amber-500 group-hover:scale-110">
              <Activity className="h-7 w-7 text-amber-500 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card premium-border p-8 flex flex-col justify-center gap-3 group relative overflow-hidden bg-primary/5">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">System Integrity</span>
            </div>
            <p className="text-[11px] font-bold text-white/70 leading-relaxed uppercase tracking-wider">
              Inventory synchronized with local hub nodes. Real-time lifecycle tracking active for all registered units.
            </p>
          </div>
        </div>

        {/* Registry Section */}
        <div className="animate-in fade-in slide-in-from-bottom-10 duration-1000 delay-300">
          <div className="flex items-center gap-4 mb-6 px-2">
            <div className="h-10 w-1 bg-primary rounded-full shadow-[0_0_15px_rgba(var(--primary),0.6)]" />
            <div className="space-y-1">
              <h2 className="text-2xl font-black uppercase tracking-tighter text-white/90 leading-none">Resource Matrix</h2>
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-muted-foreground/50">Unified Inventory Protocol</p>
            </div>
          </div>

          <div className="glass-card premium-border bg-[#030712]/40 backdrop-blur-3xl shadow-2xl ring-1 ring-white/5 overflow-hidden">
            {assets.length === 0 && !isLoading ? (
              <div className="p-24 text-center">
                <EmptyState
                  icon={Package}
                  title="Registry Offline"
                  description="No organizational assets detected in the current sector. Initialize the registry by deploying your first unit."
                  action={
                    <PermissionGate permission="assets:create">
                      <AssetDialog onSuccess={fetchAssets} />
                    </PermissionGate>
                  }
                />
              </div>
            ) : (
              <div className="p-4 sm:p-8">
                <DataTable
                  columns={columns}
                  data={assets}
                  isLoading={isLoading}
                  searchKey="name"
                  searchPlaceholder="Scan registry by name, serial or location..."
                />
              </div>
            )}
          </div>
        </div>

        {/* Operational Footer */}
        <div className="mt-20 pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8 opacity-30 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-700">
          <div className="flex items-center gap-6">
            <div className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
              <Box className="h-5 w-5 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white">Logistics Integrity Protocol</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Global Resource Identifier (GRID) Synchronization Active</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <div className="flex -space-x-3">
               {[1,2,3].map(i => (
                 <div key={i} className="h-8 w-8 rounded-full border-2 border-[#030712] bg-white/5 flex items-center justify-center">
                   <Monitor className="h-3 w-3 text-muted-foreground" />
                 </div>
               ))}
             </div>
             <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/60 ml-2">Active Monitor Nodes</span>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
