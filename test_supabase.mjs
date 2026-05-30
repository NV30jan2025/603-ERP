import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testQuery() {
  console.log("Testing getPendingApprovals query...");
  const { data, error } = await supabase
    .from("approval_requests")
    .select(`
      *,
      user:users!approval_requests_requester_id_fkey(id, full_name, email),
      steps:approval_steps(*)
    `)
    .in("status", ["pending", "in_review"])
    .order("created_at", { ascending: false });
    
  if (error) {
    console.error("Pending approvals query error:", error);
  } else {
    console.log("Pending approvals query success.");
  }
}

testQuery();
