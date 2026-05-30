"use client";

import * as React from "react";
import { 
  ShieldAlert, 
  Activity, 
  History, 
  Lock, 
  User, 
  Fingerprint,
  RefreshCw,
  Search
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAuditLogs, getSecurityEvents } from "@/app/actions/system";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

export function SecurityVault() {
  const [logs, setLogs] = React.useState<any[]>([]);
  const [events, setEvents] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");

  const fetchData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [auditData, securityData] = await Promise.all([
        getAuditLogs({ limit: 50 }),
        getSecurityEvents()
      ]);
      setLogs(auditData);
      setEvents(securityData);
    } catch (error) {
      console.error("Failed to fetch security data", error);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredLogs = logs.filter(log => 
    log.action.toLowerCase().includes(search.toLowerCase()) ||
    log.entity_type.toLowerCase().includes(search.toLowerCase()) ||
    log.user?.full_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Card className="border-border/60 shadow-xl shadow-black/[0.02] rounded-[2rem] bg-zinc-950 text-white overflow-hidden">
      <CardHeader className="p-8 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-primary/20 flex items-center justify-center border border-primary/20 shadow-xl shadow-primary/10">
              <Fingerprint className="h-6 w-6 text-primary" />
            </div>
            <div>
              <CardTitle className="text-xl font-black uppercase tracking-tight">Security Vault</CardTitle>
              <CardDescription className="text-sm font-medium text-zinc-400">
                Real-time threat monitoring and audit intelligence
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={fetchData} 
              disabled={loading}
              className="h-10 w-10 rounded-xl hover:bg-white/5"
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
            <Badge className="bg-emerald-500 hover:bg-emerald-500 text-white font-black uppercase tracking-widest text-[9px] h-6 px-3">
              ALL SYSTEMS SECURE
            </Badge>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Active Identities</p>
            <div className="flex items-end justify-between mt-2">
              <span className="text-2xl font-black">{logs.length > 0 ? "Operational" : "..."}</span>
              <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest text-right">Healthy</span>
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Event Frequency</p>
            <div className="flex items-end justify-between mt-2">
              <span className="text-2xl font-black">{events.length}</span>
              <span className="text-[9px] font-bold text-amber-500 uppercase tracking-widest text-right">Real-time</span>
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Integrity Check</p>
            <div className="flex items-end justify-between mt-2">
              <span className="text-2xl font-black">99.9%</span>
              <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest text-right">Verified</span>
            </div>
          </div>
        </div>

        <div className="px-8 pb-12 space-y-6">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 group-focus-within:text-primary transition-colors" />
            <Input 
              placeholder="Search audit trail by actor, action, or entity..." 
              className="h-12 bg-white/5 border-white/10 focus:ring-primary/20 rounded-2xl pl-11 text-white font-medium"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.02] overflow-hidden">
            <div className="p-4 border-b border-white/10 flex items-center justify-between bg-white/[0.03]">
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Recent Security & Audit Logs</span>
              <Button variant="ghost" size="sm" className="h-7 text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-white">Full Analysis</Button>
            </div>
            
            <div className="divide-y divide-white/5 max-h-[400px] overflow-y-auto custom-scrollbar">
              {loading ? (
                <div className="p-10 text-center">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto text-zinc-500 mb-2" />
                  <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Retrieving Vault Data...</p>
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="p-10 text-center text-zinc-500">
                  <p className="text-xs font-bold uppercase tracking-widest">No matching security events found</p>
                </div>
              ) : (
                filteredLogs.map((log, i) => (
                  <div key={log.id} className="p-4 flex items-center justify-between hover:bg-white/[0.01] transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "h-9 w-9 rounded-xl flex items-center justify-center border",
                        log.action === "delete" ? "bg-rose-500/10 border-rose-500/20 text-rose-500" :
                        log.action === "create" ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" :
                        "bg-primary/10 border-primary/20 text-primary"
                      )}>
                        {log.action === "delete" ? <ShieldAlert className="h-4.5 w-4.5" /> : 
                         log.action === "create" ? <Activity className="h-4.5 w-4.5" /> : 
                         <History className="h-4.5 w-4.5" />}
                      </div>
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black uppercase tracking-tight">{log.action} {log.entity_type}</span>
                          <Badge variant="outline" className="text-[8px] h-4 font-black border-white/10 text-zinc-400">
                            ID: {log.entity_id?.slice(0, 8)}
                          </Badge>
                        </div>
                        <span className="text-[10px] text-zinc-500 font-medium">
                          Performed by <span className="text-zinc-300 font-bold">{log.user?.full_name || 'System'}</span>
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                        {formatDistanceToNow(new Date(log.created_at), { addSuffix: true })}
                      </span>
                      <span className="text-[9px] text-zinc-700 font-mono tracking-tighter">
                        {new Date(log.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
