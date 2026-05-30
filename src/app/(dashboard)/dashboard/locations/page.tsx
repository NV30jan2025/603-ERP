"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  Building2, 
  MapPin, 
  Users, 
  CheckCircle2, 
  Plus,
  Search,
  Filter,
  Download,
  Globe,
  Activity,
  Network,
  LayoutGrid,
  TrendingUp,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DataTable } from "@/components/shared/data-table";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { type DbLocation } from "@/types";
import { toast } from "sonner";
import { getLocations } from "@/app/actions/locations";
import { getColumns } from "./columns";
import { LocationDialog } from "./location-dialog";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/shared/empty-state";

export default function LocationsPage() {
  const [locations, setLocations] = useState<DbLocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingLocation, setEditingLocation] = useState<DbLocation | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [cityFilter, setCityFilter] = useState<string>("all");

  const loadLocations = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getLocations();
      setLocations(data);
    } catch (error) {
      toast.error("Failed to sync facility network");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  const onEdit = (location: DbLocation) => {
    setEditingLocation(location);
    setIsDialogOpen(true);
  };

  const onAdd = () => {
    setEditingLocation(null);
    setIsDialogOpen(true);
  };

  const columns = getColumns(loadLocations, onEdit);

  const displayedLocations = locations.filter(loc => {
    const nameLower = loc.name?.toLowerCase() || "";
    return (
      nameLower !== "offsite work" &&
      nameLower !== "work from home" &&
      !nameLower.includes("warehouse")
    );
  });

  const filteredLocations = displayedLocations.filter(loc => {
    const matchesSearch = 
      loc.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loc.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      loc.address?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCity = cityFilter === "all" ? true : loc.city === cityFilter;
    
    return matchesSearch && matchesCity;
  });

  const cities = Array.from(new Set(displayedLocations.map(l => l.city).filter(Boolean)));

  // Advanced Stats Calculation
  const stats = {
    total: displayedLocations.length,
    active: displayedLocations.filter(l => l.is_active).length,
    capacity: displayedLocations.reduce((acc, l) => acc + (l.capacity || 0), 0),
    occupied: displayedLocations.reduce((acc, l) => acc + (l.occupied_seats || 0), 0),
    cities: new Set(displayedLocations.map(l => l.city)).size,
  };

  return (
    <PermissionGate permission="locations:read" fallback={<AccessDenied />}>
      <div className="space-y-12 max-w-[1600px] mx-auto pb-20 px-4 sm:px-6">
        {/* Cinematic Header Section */}
        <div className="relative pt-12 flex flex-col md:flex-row md:items-end justify-between gap-8 animate-in fade-in slide-in-from-top-8 duration-1000">
          <div className="space-y-6 relative z-10">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 backdrop-blur-xl flex items-center justify-center border border-primary/20 shadow-2xl shadow-primary/10 group overflow-hidden">
                <Globe className="h-6 w-6 text-primary animate-pulse relative z-10" />
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
              </div>
              <div className="flex flex-col">
                <Badge variant="outline" className="w-fit bg-primary/5 text-primary border-primary/20 px-3 py-0.5 rounded-full text-[10px] font-[1000] uppercase tracking-[0.2em] backdrop-blur-sm">
                  Infrastructure Protocol
                </Badge>
                <div className="flex items-center gap-2 text-[10px] font-black text-muted-foreground/40 uppercase tracking-widest mt-1">
                  <Activity className="h-3 w-3" />
                  Grid Status: <span className="text-emerald-500 italic">Operational</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <h1 className="text-5xl md:text-7xl font-[1000] tracking-tighter leading-[0.9] text-gradient">
                Network <br />
                <span className="text-foreground">Facilities</span>
              </h1>
              <p className="text-muted-foreground/70 text-lg font-medium max-w-2xl leading-relaxed">
                Architectural command center for global coworking hubs. Orchestrate regional nodes, 
                capacity allocation, and operational health with sub-millisecond precision.
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 shrink-0 relative z-10 pb-2">
            <PermissionGate permission="locations:create">
              <Button 
                onClick={onAdd}
                size="lg" 
                className="primary-gradient h-14 px-10 rounded-[2rem] gap-3 font-black text-[10px] uppercase tracking-[0.2em] shadow-[0_20px_40px_rgba(var(--primary),0.3)] border-t border-white/20 hover:scale-[1.02] transition-all active:scale-95 hover:shadow-[0_25px_50px_rgba(var(--primary),0.4)]"
              >
                <Plus className="h-6 w-6 stroke-[3]" />
                Add New Location
              </Button>
            </PermissionGate>
          </div>

          {/* Decorative background elements */}
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="absolute -top-12 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />
        </div>

        {/* Global Network Intelligence Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative z-10">
          <Card className="glass-card card-hover premium-border p-8 flex flex-col justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100 fill-mode-both">
            <div className="absolute -right-6 -bottom-6 opacity-[0.03] group-hover:opacity-[0.08] group-hover:scale-125 group-hover:rotate-12 transition-all duration-700">
              <Building2 className="h-40 w-40 text-primary" />
            </div>
            <div className="flex items-center justify-between mb-8">
              <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shadow-inner group-hover:bg-primary group-hover:text-white transition-all duration-500 border border-primary/20">
                <Building2 className="h-7 w-7 text-primary group-hover:text-white transition-colors" />
              </div>
              <Badge className="bg-primary/5 text-primary border-primary/10 text-[10px] font-black uppercase tracking-widest px-3 py-1">Nodes</Badge>
            </div>
            <div className="space-y-1 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Total Facilities</p>
              <h3 className="text-5xl font-[1000] tracking-tighter text-gradient leading-none">{stats.total}</h3>
              <div className="flex items-center gap-2 mt-2">
                <div className="flex -space-x-2">
                  {[1,2,3].map(i => (
                    <div key={i} className="h-5 w-5 rounded-full border-2 border-background bg-slate-200 dark:bg-slate-800" />
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-widest">Active Footprint</p>
              </div>
            </div>
          </Card>
          
          <Card className="glass-card card-hover premium-border p-8 flex flex-col justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200 fill-mode-both">
            <div className="absolute -right-6 -bottom-6 opacity-[0.03] group-hover:opacity-[0.08] group-hover:scale-125 group-hover:rotate-12 transition-all duration-700">
              <Users className="h-40 w-40 text-indigo-500" />
            </div>
            <div className="flex items-center justify-between mb-8">
              <div className="h-14 w-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center shadow-inner group-hover:bg-indigo-500 group-hover:text-white transition-all duration-500 border border-indigo-500/20">
                <Users className="h-7 w-7 text-indigo-500 group-hover:text-white transition-colors" />
              </div>
              <Badge className="bg-indigo-500/5 text-indigo-500 border-indigo-500/10 text-[10px] font-black uppercase tracking-widest px-3 py-1">Capacity</Badge>
            </div>
            <div className="space-y-1 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Occupied / Total Seats</p>
              <div className="flex items-baseline gap-2">
                <h3 className="text-5xl font-[1000] tracking-tighter text-indigo-600 leading-none">{stats.occupied}</h3>
                <span className="text-xl font-[1000] tracking-tighter text-muted-foreground/30">/</span>
                <span className="text-2xl font-[1000] tracking-tighter text-muted-foreground/50">{stats.capacity}</span>
              </div>
              <div className="mt-3 h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden border border-black/5 dark:border-white/5">
                <div 
                  className="h-full bg-indigo-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.3)] transition-all duration-700"
                  style={{ width: `${stats.capacity > 0 ? Math.min(Math.round((stats.occupied / stats.capacity) * 100), 100) : 0}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-widest mt-1">
                {stats.capacity > 0 ? Math.round((stats.occupied / stats.capacity) * 100) : 0}% Utilized
              </p>
            </div>
          </Card>

          <Card className="glass-card card-hover premium-border p-8 flex flex-col justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both">
            <div className="absolute -right-6 -bottom-6 opacity-[0.03] group-hover:opacity-[0.08] group-hover:scale-125 group-hover:rotate-12 transition-all duration-700">
              <Globe className="h-40 w-40 text-blue-500" />
            </div>
            <div className="flex items-center justify-between mb-8">
              <div className="h-14 w-14 rounded-2xl bg-blue-500/10 flex items-center justify-center shadow-inner group-hover:bg-blue-500 group-hover:text-white transition-all duration-500 border border-blue-500/20">
                <Globe className="h-7 w-7 text-blue-600 group-hover:text-white transition-colors" />
              </div>
              <Badge className="bg-blue-500/5 text-blue-500 border-blue-500/10 text-[10px] font-black uppercase tracking-widest px-3 py-1">Markets</Badge>
            </div>
            <div className="space-y-1 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Geographic Hubs</p>
              <h3 className="text-5xl font-[1000] tracking-tighter text-blue-600 leading-none">{stats.cities}</h3>
              <p className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-widest mt-2 flex items-center gap-1.5">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                Expanding coverage
              </p>
            </div>
          </Card>

          <Card className="glass-card card-hover premium-border p-8 flex flex-col justify-between group overflow-hidden relative animate-in fade-in slide-in-from-bottom-4 duration-700 delay-400 fill-mode-both">
            <div className="absolute -right-6 -bottom-6 opacity-[0.03] group-hover:opacity-[0.08] group-hover:scale-125 group-hover:rotate-12 transition-all duration-700">
              <Activity className="h-40 w-40 text-emerald-500" />
            </div>
            <div className="flex items-center justify-between mb-8">
              <div className="h-14 w-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center shadow-inner group-hover:bg-emerald-500 group-hover:text-white transition-all duration-500 border border-emerald-500/20">
                <CheckCircle2 className="h-7 w-7 text-emerald-600 group-hover:text-white transition-colors" />
              </div>
              <Badge className="bg-emerald-500/5 text-emerald-500 border-emerald-500/10 text-[10px] font-black uppercase tracking-widest px-3 py-1">Health</Badge>
            </div>
            <div className="space-y-1 relative z-10">
              <p className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Network Pulse</p>
              <h3 className="text-5xl font-[1000] tracking-tighter text-emerald-500 leading-none">{stats.active === stats.total ? "100%" : `${Math.round((stats.active/stats.total)*100)}%`}</h3>
              <p className="text-[10px] text-muted-foreground/60 font-bold uppercase tracking-widest mt-2">Operational Integrity</p>
            </div>
          </Card>
        </div>

        {/* Facility Registry Protocol */}
        <Card className="glass-card premium-border overflow-hidden animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-500 relative z-10">
          <CardHeader className="p-10 border-b border-white/5 bg-white/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-10 opacity-5">
              <LayoutGrid className="h-32 w-32 text-primary" />
            </div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-3 w-3 rounded-full bg-primary animate-pulse shadow-[0_0_12px_rgba(var(--primary),0.6)]" />
                  <CardTitle className="text-2xl font-[1000] uppercase tracking-tighter italic">Facility Registry</CardTitle>
                </div>
                <CardDescription className="text-base font-medium text-muted-foreground/60 max-w-xl">
                  Comprehensive listing of all architectural nodes within the Workved Portal network grid.
                  Monitor performance and manage infrastructure specs.
                </CardDescription>
              </div>
              <div className="flex flex-col md:flex-row md:items-center gap-4">
                <div className="relative w-full md:w-80">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
                  <Input 
                    placeholder="Search hubs by name, city or address..." 
                    className="pl-10 bg-white/5 border-white/10 rounded-xl h-10 font-medium text-xs focus:ring-primary/20 transition-all"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select value={cityFilter} onValueChange={setCityFilter}>
                  <SelectTrigger className="w-full md:w-48 bg-white/5 border-white/10 rounded-xl h-10 font-bold text-xs uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <Filter className="h-3.5 w-3.5 text-primary" />
                      <SelectValue placeholder="All Cities" />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="glass-card border-white/10 rounded-xl">
                    <SelectItem value="all" className="text-xs font-bold uppercase tracking-wider">All Cities</SelectItem>
                    {cities.map(city => (
                      <SelectItem key={city} value={city!} className="text-xs font-bold uppercase tracking-wider">{city}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <PermissionGate permission="locations:create">
                  <LocationDialog 
                    onSuccess={loadLocations} 
                    trigger={
                      <Button className="primary-gradient h-10 px-6 rounded-xl gap-2 font-black text-[10px] uppercase tracking-wider shadow-lg shadow-primary/20 active:scale-95 transition-all">
                        <Plus className="h-4 w-4" />
                         Add New Location (Workspace)
                      </Button>
                    }
                  />
                </PermissionGate>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="p-4 sm:p-10">
              <DataTable
                columns={columns}
                data={filteredLocations}
                isLoading={isLoading}
              />
            </div>
          </CardContent>
        </Card>


        <LocationDialog 
          location={editingLocation}
          onSuccess={loadLocations}
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
        />
      </div>
    </PermissionGate>
  );
}
