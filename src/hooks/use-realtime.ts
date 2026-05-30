import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase/client";
import { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

interface UseRealtimeOptions {
  table: string;
  filter?: string;
  event?: "INSERT" | "UPDATE" | "DELETE" | "*";
  onData?: (payload: RealtimePostgresChangesPayload<any>) => void;
  enabled?: boolean;
  /** Debounce interval in ms — prevents rapid-fire WAL refetches (default 250ms) */
  debounceMs?: number;
}

export function useRealtime({
  table,
  filter,
  event = "*",
  onData,
  enabled = true,
  debounceMs = 250,
}: UseRealtimeOptions) {
  // Stable ref for the callback so channel doesn't re-subscribe on every render
  const callbackRef = useRef(onData);
  callbackRef.current = onData;

  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const channelName = `realtime-${table}-${filter || "all"}-${Math.random().toString(36).substring(7)}`;
    const channel = supabase.channel(channelName);

    channel
      .on(
        "postgres_changes",
        {
          event,
          schema: "public",
          table,
          filter,
        },
        (payload) => {
          // Debounce rapid WAL events (e.g. bulk inserts)
          if (timer) clearTimeout(timer);
          timer = setTimeout(() => {
            if (callbackRef.current) {
              callbackRef.current(payload);
            }
          }, debounceMs);
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          console.log(`[Realtime] Subscribed to ${table} changes`);
        }
        if (status === "CHANNEL_ERROR") {
          console.error(`[Realtime] Error subscribing to ${table}`);
        }
      });

    return () => {
      if (timer) clearTimeout(timer);
      supabase.removeChannel(channel);
    };
    // Only re-subscribe when these structural params change
  }, [table, filter, event, enabled, debounceMs]);
}
