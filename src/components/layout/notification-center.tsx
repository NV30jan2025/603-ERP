"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, CheckCheck, Circle, ExternalLink, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSession } from "@/components/auth-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/app/actions/notifications";
import type { DbNotification } from "@/types";
import { useRealtime } from "@/hooks/use-realtime";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

export function NotificationCenter() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<DbNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const { data: session } = useSession();
  const userId = session?.user?.id;

  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [items, unread] = await Promise.all([
        getNotifications(15),
        getUnreadNotificationCount(),
      ]);
      setNotifications(items);
      setUnreadCount(unread);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Real-time notification synchronization
  useRealtime({
    table: "notifications",
    filter: userId ? `user_id=eq.${userId}` : undefined,
    enabled: !!userId,
    onData: (payload) => {
      refresh();
      if (payload.eventType === "INSERT") {
        const newNotif = payload.new as DbNotification;
        toast.info(newNotif.title || "New Notification", {
          description: newNotif.message,
          icon: <Sparkles className="h-4 w-4 text-primary" />,
          action: newNotif.action_url ? {
            label: "View",
            onClick: () => navigate(newNotif.action_url!)
          } : undefined
        });
      }
    },
  });

  const unreadLabel = useMemo(() => {
    if (unreadCount <= 0) return null;
    if (unreadCount > 99) return "99+";
    return String(unreadCount);
  }, [unreadCount]);

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      await refresh();
      toast.success("All notifications marked as read");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to update notifications");
    }
  };

  const handleNotificationClick = async (notification: DbNotification) => {
    try {
      if (!notification.is_read) {
        await markNotificationRead(notification.id);
      }
      if (notification.action_url) {
        navigate(notification.action_url);
      }
      await refresh();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Unable to open notification");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-xl relative cursor-pointer hover:bg-primary/10 transition-all active:scale-95"
          aria-label="Notifications"
        >
          <Bell className="h-4.5 w-4.5 text-muted-foreground" />
          {unreadLabel && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center border border-background">
              {unreadLabel}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-96 p-0 mt-2 glass-card premium-border overflow-hidden">
        <div className="p-4 flex items-center justify-between bg-slate-50/50 dark:bg-white/[0.02]">
          <DropdownMenuLabel className="p-0 text-xs font-black uppercase tracking-widest text-slate-800 dark:text-white/90">
            Notification Center
          </DropdownMenuLabel>
          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20 font-black px-2.5">
                {unreadCount} ALERT{unreadCount > 1 ? 'S' : ''}
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-3 text-[10px] font-black uppercase tracking-widest hover:bg-slate-100 dark:hover:bg-white/5 text-muted-foreground hover:text-foreground"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
            >
              Clear All
            </Button>
          </div>
        </div>

        <DropdownMenuSeparator className="bg-slate-100 dark:bg-white/5" />

        <div className="max-h-[450px] overflow-auto py-2 px-2 space-y-1">
          {loading && notifications.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-4">
              <div className="h-8 w-8 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/50">Synchronizing...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-20 flex flex-col items-center justify-center text-center space-y-4 opacity-40">
              <div className="h-12 w-12 rounded-2xl bg-slate-50 dark:bg-white/5 flex items-center justify-center border border-slate-100 dark:border-white/10">
                <Bell className="h-6 w-6 text-muted-foreground" />
              </div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground">No active signals</p>
            </div>
          ) : (
            notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className={cn(
                  "p-4 rounded-xl items-start cursor-pointer transition-all gap-4 border border-transparent",
                  notification.is_read ? "opacity-60" : "bg-slate-50/50 border-slate-100/50 hover:bg-slate-100 dark:bg-white/[0.03] dark:border-white/5 dark:hover:bg-white/[0.05]"
                )}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="pt-1">
                  {notification.is_read ? (
                    <div className="h-2 w-2 rounded-full bg-muted-foreground/20" />
                  ) : (
                    <div className="h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_rgba(var(--primary),0.5)] animate-pulse" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-black tracking-tight text-slate-800 dark:text-white/90 uppercase">{notification.title}</p>
                    <p className="text-[9px] font-bold text-muted-foreground/40 whitespace-nowrap">
                      {notification.created_at ? format(new Date(notification.created_at), "HH:mm") : "Recently"}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground/70 leading-relaxed line-clamp-2">{notification.message}</p>
                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-[9px] font-bold text-muted-foreground/30 uppercase tracking-widest italic">
                      System Broadcast
                    </span>
                    {notification.action_url && (
                      <ExternalLink className="h-3 w-3 text-primary/40 group-hover:text-primary transition-colors" />
                    )}
                  </div>
                </div>
              </DropdownMenuItem>
            ))
          )}
        </div>
        
        <DropdownMenuSeparator className="bg-slate-100 dark:bg-white/5" />
        <div className="p-3 text-center bg-slate-50/30 dark:bg-white/[0.01]">
          <p className="text-[9px] font-black uppercase tracking-[0.4em] text-muted-foreground/30">End of Telemetry Feed</p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

