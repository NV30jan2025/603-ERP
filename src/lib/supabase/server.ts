// ============================================
// Supabase Client - Browser Compatible (Vite SPA)
// ============================================
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * In a Vite SPA, there is no "server" context. 
 * This file is kept to maintain compatibility with "action" files 
 * that were originally designed for a server environment.
 */
export function createClient() {
  const supabaseUrl =
    import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
    import.meta.env.VITE_NEXT_PUBLIC_SUPABASE_URL ||
    "https://raqsemezjjxzoukjxrxf.supabase.co";

  // This adapter runs in a browser-compatible environment for this project,
  // so only public anon credentials are allowed here.
  const supabaseKey =
    import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase environment variables");
  }

  return createSupabaseClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}
