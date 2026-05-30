"use client";

import { ApprovalsDashboard } from "@/components/dashboard/workflow/approvals-dashboard";
import { ApprovalInbox } from "@/components/shared/approval-inbox";
import { PermissionGate, AccessDenied } from "@/components/shared/permission-gate";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Inbox, History, ShieldCheck, Zap, Layers, Command } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function ApprovalsPage() {
  return (
    <PermissionGate permission="approvals:read" fallback={<AccessDenied />}>
      <div className="space-y-10 max-w-[1600px] mx-auto pb-20 px-4 sm:px-8">
        
        {/* Cinematic Header Section */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-indigo-500/20 rounded-[2rem] blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-8 animate-in fade-in slide-in-from-top-6 duration-1000">
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.3em] backdrop-blur-md">
                  Governance & Authorization Unit
                </Badge>
              </div>
              <h1 className="text-5xl font-black tracking-tighter text-slate-900 dark:text-white sm:text-7xl leading-[0.9]">
                Approval <span className="text-gradient">Center</span>
              </h1>
              <p className="text-muted-foreground/60 text-lg font-medium max-w-2xl leading-relaxed">
                Centralized orchestration of cross-module authorizations, security-sensitive overrides, and operational workflow transitions.
              </p>
            </div>
            
            <div className="flex items-center gap-6 shrink-0 bg-white/5 backdrop-blur-xl border border-white/10 p-2 rounded-2xl">
               <div className="flex flex-col items-center px-4 py-2 border-r border-white/5">
                 <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1">Latency</span>
                 <span className="text-sm font-black text-emerald-500 flex items-center gap-1">
                   <Zap className="h-3 w-3" /> Real-time
                 </span>
               </div>
               <div className="flex flex-col items-center px-4 py-2">
                 <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-1">Security</span>
                 <span className="text-sm font-black text-primary flex items-center gap-1">
                   <ShieldCheck className="h-3 w-3" /> Lvl Max
                 </span>
               </div>
            </div>
          </div>
        </div>

        {/* Tab System Navigation */}
        <Tabs defaultValue="inbox" className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-1000 delay-300">
          <div className="flex items-center justify-between border-b border-white/5 pb-2">
            <TabsList className="bg-transparent h-12 p-0 gap-8">
              <TabsTrigger 
                value="inbox" 
                className="bg-transparent border-none p-0 h-12 text-muted-foreground data-[state=active]:text-primary data-[state=active]:bg-transparent relative group overflow-visible"
              >
                <div className="flex items-center gap-3 px-2">
                  <Inbox className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-[0.2em]">Action Required</span>
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary scale-x-0 group-data-[state=active]:scale-x-100 transition-transform duration-500 rounded-t-full shadow-[0_-4px_12px_rgba(var(--primary),0.4)]" />
              </TabsTrigger>
              <TabsTrigger 
                value="history" 
                className="bg-transparent border-none p-0 h-12 text-muted-foreground data-[state=active]:text-primary data-[state=active]:bg-transparent relative group overflow-visible"
              >
                <div className="flex items-center gap-3 px-2">
                  <History className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-[0.2em]">Intelligence History</span>
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary scale-x-0 group-data-[state=active]:scale-x-100 transition-transform duration-500 rounded-t-full" />
              </TabsTrigger>
              <TabsTrigger 
                value="config" 
                className="bg-transparent border-none p-0 h-12 text-muted-foreground data-[state=active]:text-primary data-[state=active]:bg-transparent relative group overflow-visible"
              >
                <div className="flex items-center gap-3 px-2">
                  <Layers className="h-4 w-4" />
                  <span className="text-[11px] font-black uppercase tracking-[0.2em]">Workflow Logic</span>
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary scale-x-0 group-data-[state=active]:scale-x-100 transition-transform duration-500 rounded-t-full" />
              </TabsTrigger>
            </TabsList>
            
            <div className="hidden md:flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/5 text-[10px] font-bold text-muted-foreground uppercase tracking-widest backdrop-blur-sm">
              <Command className="h-3 w-3" /> Governance Protocol v4.0.2
            </div>
          </div>

          <TabsContent value="inbox" className="mt-0 outline-none focus-visible:ring-0">
            <ApprovalInbox />
          </TabsContent>

          <TabsContent value="history" className="mt-0 outline-none focus-visible:ring-0">
            <div className="glass-card premium-border bg-[#030712]/40 backdrop-blur-3xl shadow-2xl p-4 sm:p-8">
              <ApprovalsDashboard initialRequests={[]} />
            </div>
          </TabsContent>

          <TabsContent value="config" className="mt-0 outline-none focus-visible:ring-0">
            <div className="glass-card premium-border bg-[#030712]/40 backdrop-blur-3xl shadow-2xl p-20 text-center relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
              <div className="relative z-10 space-y-6">
                <div className="h-20 w-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto shadow-2xl shadow-primary/20 group-hover:rotate-12 transition-transform duration-700">
                  <ShieldCheck className="h-10 w-10 text-primary" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">Dynamic Workflow Engine</h3>
                  <p className="text-sm text-muted-foreground/60 max-w-md mx-auto font-medium leading-relaxed">
                    Visual orchestration of multi-stage approval matrices, automated conditional escalations, and cross-departmental logic gates.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3">
                  <div className="h-1 w-12 rounded-full bg-primary/20" />
                  <span className="text-[10px] font-black uppercase tracking-[0.4em] text-primary">In Development</span>
                  <div className="h-1 w-12 rounded-full bg-primary/20" />
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Global Operational Footer */}
        <div className="mt-20 pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8 opacity-30 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-700">
          <div className="flex items-center gap-6">
            <div className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-900 dark:text-white">Neural Workflow Relay</p>
              <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">End-to-End Encryption & Audit Traceability Active</p>
            </div>
          </div>
          <div className="text-[9px] font-black uppercase tracking-[0.4em] text-muted-foreground/60">
            Authorized Personnel Only • Secure Data Vector
          </div>
        </div>
      </div>
    </PermissionGate>
  );
}
