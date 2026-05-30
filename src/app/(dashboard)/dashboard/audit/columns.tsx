"use client";

import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { 
  User, 
  Activity, 
  Clock, 
  Globe, 
  Monitor, 
  Database,
  ArrowRight,
  Eye
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

export const columns: ColumnDef<any>[] = [
  {
    accessorKey: "created_at",
    header: "Timestamp",
    cell: ({ row }) => {
      const date = new Date(row.getValue("created_at"));
      return (
        <div className="flex items-center gap-2 text-xs font-medium">
          <Clock className="h-3 w-3 text-muted-foreground" />
          <div className="flex flex-col">
            <span>{format(date, "MMM dd, yyyy")}</span>
            <span className="text-[10px] text-muted-foreground">{format(date, "HH:mm:ss")}</span>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "user",
    header: "Identity",
    cell: ({ row }) => {
      const user = row.getValue("user") as any;
      return (
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <User className="h-4 w-4 text-primary" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-black truncate">{user?.full_name || "System"}</span>
            <span className="text-[10px] text-muted-foreground truncate">{user?.email || "automated-process"}</span>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "action",
    header: "Operation",
    cell: ({ row }) => {
      const action = row.getValue("action") as string;
      const getActionColor = (a: string) => {
        const action = a.toLowerCase();
        if (action.includes("delete") || action.includes("rejected")) return "bg-rose-500/10 text-rose-500 border-rose-500/20 shadow-[0_0_15px_rgba(244,63,94,0.1)]";
        if (action.includes("create") || action.includes("approved")) return "bg-emerald-500/10 text-emerald-500 border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]";
        if (action.includes("update") || action.includes("edit")) return "bg-amber-500/10 text-amber-500 border-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.1)]";
        return "bg-primary/10 text-primary border-primary/20 shadow-[0_0_15px_rgba(var(--primary),0.1)]";
      };

      return (
        <Badge variant="outline" className={`font-black text-[9px] uppercase tracking-[0.2em] px-2.5 py-1 rounded-lg transition-all duration-300 hover:scale-105 ${getActionColor(action)}`}>
          {action}
        </Badge>
      );
    },
  },
  {
    accessorKey: "entity_type",
    header: "Target Node",
    cell: ({ row }) => {
      const type = row.getValue("entity_type") as string;
      return (
        <div className="flex items-center gap-2 group/node cursor-default">
          <div className="p-1.5 rounded-md bg-white/5 border border-white/10 group-hover/node:border-primary/30 transition-colors">
            <Database className="h-3 w-3 text-muted-foreground group-hover/node:text-primary transition-colors" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-white/70 group-hover/node:text-white transition-colors">{type}</span>
        </div>
      );
    },
  },
  {
    id: "details",
    header: "Data Delta",
    cell: ({ row }) => {
      const log = row.original;
      return (
        <Dialog>
          <DialogTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-8 px-3 rounded-xl gap-2 font-black text-[9px] uppercase tracking-widest hover:bg-primary/10 hover:text-primary transition-all active:scale-95 group"
            >
              <Eye className="h-3.5 w-3.5 transition-transform group-hover:scale-110" />
              View Payload
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl glass-card premium-border p-0 overflow-hidden shadow-2xl">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-rose-500/5 pointer-events-none" />
            <DialogHeader className="p-8 bg-white/[0.02] border-b border-white/10 relative">
              <div className="flex items-center gap-4 mb-3">
                <div className="h-12 w-12 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-lg">
                  <Activity className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tighter">Audit <span className="text-primary">Intelligence</span></DialogTitle>
                  <DialogDescription className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">
                    Cryptographic capture of system state transition.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] p-8 relative">
              <div className="space-y-8">
                <div className="grid grid-cols-2 gap-6">
                  <div className="p-5 rounded-[2rem] bg-white/[0.03] border border-white/10 shadow-inner">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground mb-3 px-1">Action Profile</p>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black tracking-tight">{log.action}</span>
                      <Badge variant="outline" className="text-[8px] font-black uppercase tracking-widest bg-primary/10 text-primary border-primary/20">Active</Badge>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest mt-2 px-1 opacity-60">{log.entity_type} • {log.entity_id?.slice(0, 8)}...</p>
                  </div>
                  <div className="p-5 rounded-[2rem] bg-white/[0.03] border border-white/10 shadow-inner">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground mb-3 px-1">Origin Node</p>
                    <div className="flex items-center gap-2 text-sm font-black tracking-tight">
                      <Globe className="h-4 w-4 text-primary/70" />
                      {log.ip_address || "Internal Core"}
                    </div>
                    <div className="flex items-center gap-2 text-[9px] text-muted-foreground font-bold uppercase tracking-widest mt-2 px-1">
                      <Monitor className="h-3.5 w-3.5" />
                      <span className="truncate max-w-[150px]">{log.user_agent?.split('/')[0] || "System Agent"}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-[11px] font-black uppercase tracking-[0.4em] text-white/40 mb-5 px-2">Transition Matrix</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between px-3">
                          <p className="text-[9px] font-black uppercase tracking-widest text-rose-500/80">Original State</p>
                          <Badge variant="outline" className="text-[7px] h-4 font-black border-rose-500/30 text-rose-500">DEPRECATED</Badge>
                        </div>
                        <pre className="p-5 rounded-[1.5rem] bg-black/40 text-rose-400 text-[11px] font-mono border border-rose-500/10 overflow-auto max-h-[250px] shadow-2xl backdrop-blur-md">
                          {log.old_values ? JSON.stringify(log.old_values, null, 2) : "NULL"}
                        </pre>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between px-3">
                          <p className="text-[9px] font-black uppercase tracking-widest text-emerald-500/80">Target State</p>
                          <Badge variant="outline" className="text-[7px] h-4 font-black border-emerald-500/30 text-emerald-500">ACTIVE</Badge>
                        </div>
                        <pre className="p-5 rounded-[1.5rem] bg-black/40 text-emerald-400 text-[11px] font-mono border border-emerald-500/10 overflow-auto max-h-[250px] shadow-2xl backdrop-blur-md">
                          {log.new_values ? JSON.stringify(log.new_values, null, 2) : "NULL"}
                        </pre>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      );
    },
  },
];
