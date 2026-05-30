import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function testQuery() {
  console.log("Testing leave requests query with user.location_id...");
  let query = supabase
    .from("leave_requests")
    .select(`
      *,
      user:users!leave_requests_user_id_fkey!inner(location_id, full_name, email, role),
      hr_reviewer:users!leave_requests_hr_reviewed_by_fkey(full_name),
      manager_reviewer:users!leave_requests_manager_reviewed_by_fkey(full_name)
    `)
    .order("created_at", { ascending: false });

  // Test location scoping
  const locationId = "00000000-0000-0000-0000-000000000000"; // Test UUID
  query = query.eq("user.location_id", locationId);

  const { data, error } = await query;
    
  if (error) {
    console.error("Query error:", error);
  } else {
    console.log("Query success:", data ? data.length : 0, "records");
  }
}

testQuery();
