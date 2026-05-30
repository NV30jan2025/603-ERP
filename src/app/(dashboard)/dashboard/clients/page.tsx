"use client";

import { useEffect, useState, useCallback } from "react";
import { 
  Building2, 
  Plus, 
  Users, 
  LayoutDashboard, 
  Calendar,
  Search,
  Filter,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Briefcase,
  Zap,
  Globe,
  BarChart3,
  RefreshCw,
  MoreVertical,
  Download,
  MapPin
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { DataTable } from "@/components/shared/data-table";
import { getClients } from "@/app/actions/clients";
import { getLocations } from "@/app/actions/locations";
import { getColumns } from "./columns";
import { ClientDialog } from "./client-dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function ClientsPage() {
  const [clients, setClients] = useState<any[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");

  const fetchClients = useCallback(async () => {
    setIsLoading(true);
    try {
      const [clientsData, locationsData] = await Promise.all([
        getClients(),
        getLocations()
      ]);
      setClients(clientsData || []);
      setLocations(locationsData || []);
    } catch (error) {
      toast.error("Failed to synchronize intelligence");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const columns = getColumns(fetchClients);

  const plans = Array.from(new Set(clients.map(c => c.plan_type).filter(Boolean)));

  const filteredClients = clients.filter(client => {
    const matchesSearch = 
      client.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.company_name?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesPlan = planFilter === "all" ? true : client.plan_type === planFilter;
    const matchesStatus = statusFilter === "all" ? true : (statusFilter === "active" ? client.is_active : !client.is_active);
    const matchesLocation = locationFilter === "all" ? true : client.location_id === locationFilter;
    
    return matchesSearch && matchesPlan && matchesStatus && matchesLocation;
  });

  // Advanced Computing for Stats
  const stats = {
    total: clients.length,
    active: clients.filter(c => c.is_active).length,
    expiringSoon: clients.filter(c => {
      if (!c.end_date) return false;
      const end = new Date(c.end_date);
      const diff = end.getTime() - Date.now();
      return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000;
    }).length,
    growthRate: "+12.5%", // Mocked for design
  };

  return (
    <PermissionGate permission="clients:read" fallback={<AccessDenied />}>
      <div className="space-y-8 max-w-[1600px] mx-auto pb-10 px-4 sm:px-6">
        
        {/* Cinematic Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 animate-in fade-in slide-in-from-top-4 duration-700">
          <div className="space-y-2">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                Account Command Center
              </Badge>
            </div>
            <h1 className="text-4xl font-black tracking-tight text-gradient sm:text-5xl">
              Corporate Portfolio
            </h1>
            <p className="text-muted-foreground/80 text-lg font-medium max-w-2xl leading-relaxed">
              Orchestrate client relationships, membership lifecycles, and corporate deployments across your workspace network.
            </p>
          </div>
          
          <div className="flex items-center gap-3 shrink-0">
            <Button 
              variant="outline" 
              size="lg" 
              onClick={fetchClients}
              className="glass h-12 px-6 rounded-2xl gap-2 font-bold hover:bg-white/10 border-white/20 active:scale-95 transition-all"
            >
              <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
              Sync intelligence
            </Button>
            <PermissionGate permission="clients:create">
              <ClientDialog 
                onSuccess={fetchClients} 
                trigger={
                  <Button size="lg" className="primary-gradient h-12 px-6 rounded-2xl gap-2 font-bold shadow-xl shadow-primary/30 border-t border-white/20 active:scale-95 transition-all">
                    <Plus className="h-5 w-5" />
                    Register Entity
                  </Button>
                }
              />
            </PermissionGate>
          </div>
        </div>

        {/* Intelligence Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="glass-card card-hover p-6 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <Building2 className="h-24 w-24 text-primary" />
            </div>
            <div className="space-y-2 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Corporate Footprint</p>
              <h3 className="text-4xl font-black tracking-tighter text-gradient">{stats.total}</h3>
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full w-fit">
                <TrendingUp className="h-3 w-3" />
                {stats.growthRate} Growth
              </div>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-primary group-hover:text-white transition-all duration-500">
              <Users className="h-7 w-7 text-primary group-hover:text-white" />
            </div>
          </div>
          
          <div className="glass-card card-hover p-6 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <Zap className="h-24 w-24 text-emerald-500" />
            </div>
            <div className="space-y-2 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Active Subscriptions</p>
              <h3 className="text-4xl font-black tracking-tighter text-emerald-500">{stats.active}</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">Verified operational accounts</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500">
              <LayoutDashboard className="h-7 w-7 text-emerald-600 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card card-hover p-6 flex items-center justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200 fill-mode-both">
            <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform duration-500 group-hover:rotate-12">
              <Clock className="h-24 w-24 text-orange-500" />
            </div>
            <div className="space-y-2 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Critical Renewals</p>
              <h3 className="text-4xl font-black tracking-tighter text-orange-600">{stats.expiringSoon}</h3>
              <p className="text-xs text-muted-foreground/60 font-medium">Expiring within 7-day window</p>
            </div>
            <div className="h-14 w-14 rounded-2xl bg-orange-500/10 flex items-center justify-center relative z-10 shadow-inner group-hover:bg-orange-500 group-hover:text-white transition-all duration-500">
              <Clock className="h-7 w-7 text-orange-600 group-hover:text-white" />
            </div>
          </div>
        </div>

        {/* Portfolio Registry Section */}
        <Card className="glass-card premium-border overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-300">
          <CardHeader className="p-8 border-b border-white/5 bg-white/5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <CardTitle className="text-xl font-black uppercase tracking-tight">Portfolio Registry</CardTitle>
                <CardDescription className="text-sm font-medium text-muted-foreground/60 italic">
                  Complete ledger of organizational partnerships and membership statuses
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative w-full md:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
                  <Input 
                    placeholder="Search registry..." 
                    className="pl-10 bg-white/5 border-white/10 rounded-xl h-10 font-medium text-xs focus:ring-primary/20 transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select value={planFilter} onValueChange={setPlanFilter}>
                  <SelectTrigger className="w-[140px] bg-white/5 border-white/10 rounded-xl h-10 font-bold text-xs uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <Filter className="h-3.5 w-3.5 text-primary" />
                      <SelectValue placeholder="Plans" />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="glass-card border-white/10 rounded-xl">
                    <SelectItem value="all" className="text-xs font-bold uppercase tracking-wider">All Plans</SelectItem>
                    {plans.map(plan => (
                      <SelectItem key={plan} value={plan} className="text-xs font-bold uppercase tracking-wider">{plan}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={locationFilter} onValueChange={setLocationFilter}>
                  <SelectTrigger className="w-[140px] bg-white/5 border-white/10 rounded-xl h-10 font-bold text-xs uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-primary" />
                      <SelectValue placeholder="Hubs" />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="glass-card border-white/10 rounded-xl">
                    <SelectItem value="all" className="text-xs font-bold uppercase tracking-wider">All Hubs</SelectItem>
                    {locations.map(loc => (
                      <SelectItem key={loc.id} value={loc.id} className="text-xs font-bold uppercase tracking-wider">{loc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px] bg-white/5 border-white/10 rounded-xl h-10 font-bold text-xs uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <Filter className="h-3.5 w-3.5 text-primary" />
                      <SelectValue placeholder="All Entities" />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="glass-card border-white/10 rounded-xl">
                    <SelectItem value="all" className="text-xs font-bold uppercase tracking-wider">All Entities</SelectItem>
                    <SelectItem value="active" className="text-xs font-bold uppercase tracking-wider">Active Only</SelectItem>
                    <SelectItem value="inactive" className="text-xs font-bold uppercase tracking-wider">Inactive Only</SelectItem>
                  </SelectContent>
                </Select>
                <PermissionGate permission="clients:create">
                  <ClientDialog 
                    onSuccess={fetchClients} 
                    trigger={
                      <Button className="primary-gradient h-10 px-6 rounded-xl gap-2 font-black text-[10px] uppercase tracking-wider shadow-lg shadow-primary/20 active:scale-95 transition-all">
                        <Plus className="h-4 w-4" />
                        Onboard Client
                      </Button>
                    }
                  />
                </PermissionGate>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {clients.length === 0 && !isLoading ? (
              <div className="p-20">
                <EmptyState
                  icon={Building2}
                  title="No entities detected"
                  description="Start by registering corporate accounts and linking them to membership protocols. You can track company identities, hub deployments, and renewal cycles."
                  action={
                    <PermissionGate permission="clients:create">
                      <ClientDialog onSuccess={fetchClients} />
                    </PermissionGate>
                  }
                />
              </div>
            ) : (
              <div className="p-4 sm:p-6">
                <DataTable
                  columns={columns}
                  data={filteredClients}
                  isLoading={isLoading}
                  searchKey="name"
                  searchPlaceholder="Filter portfolio by company name..."
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PermissionGate>
  );
}
