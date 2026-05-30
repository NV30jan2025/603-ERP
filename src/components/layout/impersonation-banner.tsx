"use client";

import { useSession } from "@/components/auth-provider";
import { stopImpersonation } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { EyeOff, AlertTriangle } from "lucide-react";

export function ImpersonationBanner() {
  const { data: session, refreshSession } = useSession();

  if (!session?.impersonator) return null;

  const handleStop = async () => {
    await stopImpersonation();
    await refreshSession();
    window.location.reload(); // Hard reload to clear all states
  };

  return (
    <div className="bg-amber-500 text-white px-4 py-2 flex items-center justify-between shadow-lg animate-in slide-in-from-top duration-500 sticky top-0 z-[100]">
      <div className="flex items-center gap-3">
        <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div className="flex flex-col">
          <p className="text-sm font-bold leading-none">
            Impersonation Active
          </p>
          <p className="text-[10px] opacity-90 font-medium uppercase tracking-wider mt-1">
            Viewing as <span className="underline font-black">{session.user.name}</span> • Logged in as {session.impersonator.name}
          </p>
        </div>
      </div>
      <Button 
        variant="secondary" 
        size="sm" 
        onClick={handleStop}
        className="bg-white text-amber-600 hover:bg-white/90 font-bold text-xs rounded-full px-6 h-9 transition-all active:scale-95 border-0 shadow-sm"
      >
        <EyeOff className="h-3.5 w-3.5 mr-2" />
        Stop Viewing
      </Button>
    </div>
  );
}
