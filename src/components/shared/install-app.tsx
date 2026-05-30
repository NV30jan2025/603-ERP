"use client";

import { useState, useEffect } from "react";
import { Download, Smartphone, Monitor, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export function InstallApp() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<"mobile" | "desktop" | null>(null);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    // Detect platform
    const ua = navigator.userAgent;
    if (/Android|iPhone|iPad|iPod/i.test(ua)) {
      setPlatform("mobile");
    } else {
      setPlatform("desktop");
    }

    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener("beforeinstallprompt", handler);

    window.addEventListener("appinstalled", () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      toast.success("Workved ERP installed successfully!");
    });

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) {
      toast.info("Installation prompt not available. The app might already be installed or your browser doesn't support it.");
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === "accepted") {
      console.log("User accepted the install prompt");
    } else {
      console.log("User dismissed the install prompt");
    }
    setDeferredPrompt(null);
  };

  if (isInstalled) {
    return (
      <Card className="border-border/60 shadow-xl shadow-black/[0.02] rounded-[2rem] overflow-hidden bg-emerald-500/5 border-emerald-500/20">
        <CardHeader className="p-8">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 shadow-inner">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-xl font-black uppercase tracking-tight">App Installed</CardTitle>
              <CardDescription className="text-sm font-medium">
                Workved ERP is running in standalone mode
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="border-border/60 shadow-xl shadow-black/[0.02] rounded-[2rem] overflow-hidden group bg-primary/5 border-primary/20">
        <CardHeader className="p-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shadow-inner group-hover:scale-110 transition-transform duration-500">
                <Smartphone className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-xl font-black uppercase tracking-tight">Native Application</CardTitle>
                <CardDescription className="text-sm font-medium">
                  Add Workved ERP to your device for a premium standalone experience
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-primary/20 text-[9px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full text-primary">
                PWA Compatible
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Card className="border-border/40 shadow-lg shadow-black/[0.01] rounded-[2rem] overflow-hidden bg-muted/20">
        <CardHeader className="p-8 pb-4">
          <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Installation Guide
          </CardTitle>
          <CardDescription className="text-xs font-bold uppercase tracking-tight text-muted-foreground/60">
            Follow these steps to add the app to your home screen or desktop
          </CardDescription>
        </CardHeader>
        <CardContent className="p-8 pt-0 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-2xl bg-background border border-border/40 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Monitor className="h-4 w-4 text-primary" />
                <span className="text-[10px] font-black uppercase tracking-widest">PC (Edge/Chrome)</span>
              </div>
              <p className="text-[11px] font-medium leading-relaxed text-muted-foreground/80">
                Look at the <span className="text-foreground font-bold italic">address bar</span> on the right. 
                Click the <span className="text-primary font-bold">Install icon</span> (looks like a square with a plus) and select <span className="text-foreground font-bold">Install</span>.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-background border border-border/40 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Smartphone className="h-4 w-4 text-primary" />
                <span className="text-[10px] font-black uppercase tracking-widest">Mobile (Android)</span>
              </div>
              <p className="text-[11px] font-medium leading-relaxed text-muted-foreground/80">
                Tap the <span className="text-foreground font-bold">Menu (⋮)</span> in the top right. 
                Select <span className="text-primary font-bold">"Add to Home screen"</span> or <span className="text-primary font-bold">"Install app"</span>.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-background border border-border/40 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Smartphone className="h-4 w-4 text-rose-500" />
                <span className="text-[10px] font-black uppercase tracking-widest">iPhone (Safari)</span>
              </div>
              <p className="text-[11px] font-medium leading-relaxed text-muted-foreground/80">
                Tap the <span className="text-foreground font-bold">Share Button</span> (square with upward arrow). 
                Scroll down and tap <span className="text-rose-500 font-bold">"Add to Home Screen"</span>.
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-background border border-border/40 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <Monitor className="h-4 w-4 text-blue-500" />
                <span className="text-[10px] font-black uppercase tracking-widest">Other Browsers</span>
              </div>
              <p className="text-[11px] font-medium leading-relaxed text-muted-foreground/80">
                Go to <span className="text-foreground font-bold">Menu → Settings → Apps</span> and look for <span className="text-foreground font-bold">"Install this site as an app"</span>.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
