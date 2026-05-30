"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Trash2, FileDown, UserCheck, X, Settings2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface BatchActionDrawerProps {
  selectedCount: number;
  onClear: () => void;
  actions?: {
    label: string;
    icon: any;
    onClick: () => void;
    variant?: "default" | "destructive" | "outline" | "secondary";
  }[];
}

export function BatchActionDrawer({ selectedCount, onClear, actions = [] }: BatchActionDrawerProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-8 duration-500">
      <div className="bg-background/80 backdrop-blur-2xl border border-primary/20 shadow-[0_20px_50px_rgba(var(--primary),0.15)] px-6 py-4 rounded-[2rem] flex items-center gap-8 min-w-[500px] glass relative overflow-hidden">
        {/* Animated accent */}
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-primary/50 to-transparent animate-pulse" />
        
        <div className="flex items-center gap-4 border-r border-white/10 pr-6">
          <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
            <span className="text-sm font-black">{selectedCount}</span>
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-foreground">Items Selected</p>
            <button 
              onClick={onClear}
              className="text-[10px] font-bold text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
            >
              <X className="h-2 w-2" />
              Clear Selection
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {actions.map((action, i) => {
            const Icon = action.icon;
            return (
              <Button
                key={i}
                size="sm"
                variant={action.variant || "secondary"}
                onClick={action.onClick}
                className={cn(
                  "rounded-2xl px-4 font-bold text-[11px] uppercase tracking-wider h-10 gap-2 transition-all active:scale-95",
                  action.variant === "destructive" ? "hover:bg-rose-500 hover:text-white" : "hover:bg-primary/10 hover:text-primary"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {action.label}
              </Button>
            );
          })}
          
          {/* Default Actions if none provided */}
          {actions.length === 0 && (
            <>
              <Button
                size="sm"
                variant="secondary"
                className="rounded-2xl px-4 font-bold text-[11px] uppercase tracking-wider h-10 gap-2 hover:bg-primary/10 hover:text-primary transition-all active:scale-95"
              >
                <FileDown className="h-3.5 w-3.5" />
                Export CSV
              </Button>
              <Button
                size="sm"
                variant="destructive"
                className="rounded-2xl px-4 font-bold text-[11px] uppercase tracking-wider h-10 gap-2 hover:bg-rose-500 hover:text-white transition-all active:scale-95"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 ml-4">
          <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
          <span className="text-[9px] font-black uppercase tracking-widest text-emerald-500/70">Admin Mode Active</span>
        </div>
      </div>
    </div>
  );
}
