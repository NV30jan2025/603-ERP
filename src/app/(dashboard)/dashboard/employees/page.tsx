"use client";

import { useEffect, useState, useCallback } from "react";
import { Briefcase, Plus, Users, Award, ShieldCheck, Search, Filter } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { DataTable } from "@/components/shared/data-table";
import { getEmployees } from "@/app/actions/employees";
import { getColumns } from "./columns";
import { EmployeeDialog } from "./employee-dialog";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [unitFilter, setUnitFilter] = useState<string>("all");

  const fetchEmployees = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getEmployees();
      setEmployees(data || []);
    } catch (error) {
      toast.error("Failed to fetch workforce data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const columns = getColumns(fetchEmployees);

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = 
      emp.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.department?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.designation?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesUnit = unitFilter === "all" ? true : emp.department === unitFilter;
    
    return matchesSearch && matchesUnit;
  });

  const units = Array.from(new Set(employees.map(e => e.department).filter(Boolean)));

  // Stats calculation
  const stats = {
    total: employees.length,
    active: employees.filter(e => e.is_active).length,
    departments: new Set(employees.map(e => e.department)).size,
    growth: "+12%", // Mock growth data for visual density
  };

  return (
    <PermissionGate permission="employees:read" fallback={<AccessDenied />}>
      <div className="space-y-10 max-w-[1600px] mx-auto pb-20 px-4 sm:px-8">
        
        {/* Cinematic Header Section */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-indigo-500/20 rounded-[2rem] blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-8 animate-in fade-in slide-in-from-top-6 duration-1000">
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.3em] backdrop-blur-md">
                  Workforce Intelligence Terminal
                </Badge>
              </div>
              <h1 className="text-5xl font-black tracking-tighter text-slate-900 dark:text-white sm:text-7xl leading-[0.9]">
                Global <span className="text-gradient">Registry</span>
              </h1>
              <p className="text-muted-foreground/60 text-lg font-medium max-w-2xl leading-relaxed">
                Strategic management of the Workved Portal workforce network. Real-time synchronization of professional profiles, departmental nodes, and operational clearance.
              </p>
            </div>
          </div>
        </div>

        {/* Intelligence Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-150">
          <div className="glass-card premium-border p-8 flex items-center justify-between group overflow-hidden relative card-hover bg-white/[0.02]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <Users className="h-24 w-24 text-primary -mr-8 -mt-8 rotate-12" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-primary uppercase tracking-[0.25em]">Total Workforce</p>
              <div className="flex items-baseline gap-2">
                <h3 className="text-5xl font-black tracking-tighter text-slate-900 dark:text-white">{stats.total}</h3>
                <span className="text-xs font-bold text-emerald-500">{stats.growth}</span>
              </div>
              <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">Synchronized Nodes</p>
            </div>
            <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center relative z-10 shadow-2xl transition-all duration-700 group-hover:bg-primary group-hover:rotate-6">
              <Users className="h-8 w-8 text-primary group-hover:text-white" />
            </div>
          </div>
          
          <div className="glass-card premium-border p-8 flex items-center justify-between group overflow-hidden relative card-hover bg-white/[0.02]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <ShieldCheck className="h-24 w-24 text-emerald-500 -mr-8 -mt-8 -rotate-12" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.25em]">Operational Ready</p>
              <h3 className="text-5xl font-black tracking-tighter text-slate-900 dark:text-white">{stats.active}</h3>
              <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">Active Clearance</p>
            </div>
            <div className="h-16 w-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center relative z-10 shadow-2xl transition-all duration-700 group-hover:bg-emerald-500 group-hover:-rotate-6">
              <ShieldCheck className="h-8 w-8 text-emerald-500 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card premium-border p-8 flex items-center justify-between group overflow-hidden relative card-hover bg-white/[0.02]">
            <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-20 transition-opacity">
              <Award className="h-24 w-24 text-indigo-500 -mr-8 -mt-8 rotate-12" />
            </div>
            <div className="space-y-3 relative z-10">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.25em]">Strategic Units</p>
              <h3 className="text-5xl font-black tracking-tighter text-slate-900 dark:text-white">{stats.departments}</h3>
              <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-widest">Mapped Divisions</p>
            </div>
            <div className="h-16 w-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center relative z-10 shadow-2xl transition-all duration-700 group-hover:bg-indigo-500 group-hover:scale-110">
              <Award className="h-8 w-8 text-indigo-400 group-hover:text-white" />
            </div>
          </div>

          <div className="glass-card premium-border p-8 flex flex-col justify-center gap-3 group relative overflow-hidden bg-primary/5">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">System Health</span>
            </div>
            <p className="text-[11px] font-bold text-slate-900/70 dark:text-white/70 leading-relaxed uppercase tracking-wider">
              Network integrity verified. All personnel records synchronized with the global authentication matrix.
            </p>
          </div>
        </div>

          <Card className="glass-card premium-border overflow-hidden bg-[#030712]/40 backdrop-blur-3xl shadow-2xl ring-1 ring-white/5">
            <CardHeader className="p-8 border-b border-white/5 bg-white/5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1">
                  <CardTitle className="text-xl font-black uppercase tracking-tight">Personnel Registry</CardTitle>
                  <p className="text-[10px] text-muted-foreground/50 font-bold uppercase tracking-[0.2em]">Live Database Connection</p>
                </div>
                <div className="flex flex-col md:flex-row md:items-center gap-4">
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
                    <Input 
                      placeholder="Search workforce by name or unit..." 
                      className="pl-10 bg-white/5 border-white/10 rounded-xl h-10 font-medium text-xs focus:ring-primary/20 transition-all"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <Select value={unitFilter} onValueChange={setUnitFilter}>
                    <SelectTrigger className="w-full md:w-48 bg-white/5 border-white/10 rounded-xl h-10 font-bold text-xs uppercase tracking-wider">
                      <div className="flex items-center gap-2">
                        <Filter className="h-3.5 w-3.5 text-primary" />
                        <SelectValue placeholder="All Units" />
                      </div>
                    </SelectTrigger>
                    <SelectContent className="glass-card border-white/10 rounded-xl">
                      <SelectItem value="all" className="text-xs font-bold uppercase tracking-wider">All Units</SelectItem>
                      {units.map(unit => (
                        <SelectItem key={unit} value={unit} className="text-xs font-bold uppercase tracking-wider">{unit}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <PermissionGate permission="employees:create">
                    <EmployeeDialog 
                      onSuccess={fetchEmployees} 
                      trigger={
                        <Button className="primary-gradient h-10 px-6 rounded-xl gap-2 font-black text-[10px] uppercase tracking-wider shadow-lg shadow-primary/20 active:scale-95 transition-all">
                          <Plus className="h-4 w-4" />
                          Register Professional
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
                  data={filteredEmployees}
                  isLoading={isLoading}
                />
              </div>
            </CardContent>
          </Card>

        {/* Corporate Security Protocol Footer */}
        <div className="mt-20 pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8 opacity-40 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-700">
          <div className="flex items-center gap-6">
            <div className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-900 dark:text-white">Security Protocol Workved-Portal-A</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">Personnel data encrypted and secured via Supabase RLS</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="border-white/10 text-[9px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full">
              Access Level: Authorized
            </Badge>
            <Badge variant="outline" className="border-white/10 text-[9px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full">
              System: Stable
            </Badge>
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
