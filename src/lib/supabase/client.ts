// ============================================
// Supabase Client - Browser (Vite SPA compatible)
// ============================================
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

const supabaseUrl =
  import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  import.meta.env.VITE_NEXT_PUBLIC_SUPABASE_URL ||
  "https://raqsemezjjxzoukjxrxf.supabase.co";

// Browser clients must never use the service-role key.
const supabaseKey =
  import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase public environment variables");
}

export const supabase = createSupabaseClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export function createClient() {
  return supabase;
}
