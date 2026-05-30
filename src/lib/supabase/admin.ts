import { createClient } from "@supabase/supabase-js";
import { supabase } from "./client";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://raqsemezjjxzoukjxrxf.supabase.co";

const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY;

export function createAdminClient() {
  if (supabaseServiceKey) {
    return createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return supabase;
}
