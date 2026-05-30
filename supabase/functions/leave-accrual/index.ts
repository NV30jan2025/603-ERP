// ============================================
// Supabase Edge Function: Leave Accrual Cron Algorithm
// ============================================
// Scheduled via pg_cron on the 1st of every month.
// Calculates and credits leave balances based on attendance and tenure.
// ============================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function getWorkingDaysCount(startDate: Date, endDate: Date): number {
  let count = 0;
  const cur = new Date(startDate.getTime());
  while (cur <= endDate) {
    const dayOfWeek = cur.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    if (dayOfWeek !== 0) { // Exclude Sunday (Mon-Sat are working days)
      count++;
    }
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

Deno.serve(async (req) => {
  try {
    // Basic authorization check if needed (optional since called via internal cron)
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // 1. Calculate date ranges for the previous month
    const now = new Date();
    let lastMonthYear = now.getFullYear();
    let lastMonthIndex = now.getMonth() - 1; // 0-indexed
    if (lastMonthIndex < 0) {
      lastMonthIndex = 11;
      lastMonthYear -= 1;
    }

    const firstDay = new Date(lastMonthYear, lastMonthIndex, 1);
    const lastDay = new Date(lastMonthYear, lastMonthIndex + 1, 0);

    const workingDays = getWorkingDaysCount(firstDay, lastDay);
    if (workingDays === 0) {
      throw new Error("Working days count in previous month is zero.");
    }

    console.log(`[Leave Accrual] Processing for ${lastMonthYear}-${String(lastMonthIndex + 1).padStart(2, '0')}`);
    console.log(`[Leave Accrual] Total working days (Mon-Sat): ${workingDays}`);

    // 2. Fetch all active employees (excluding main_admin and client)
    const { data: users, error: usersError } = await supabase
      .from("users")
      .select("id, full_name, role, created_at")
      .eq("is_active", true)
      .not("role", "in", "(main_admin,client)");

    if (usersError) {
      throw new Error(`Failed to fetch users: ${usersError.message}`);
    }

    if (!users || users.length === 0) {
      return new Response(JSON.stringify({ message: "No active employees found to accrue leaves." }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // Indian Fiscal Year starts on April 1st.
    // E.g., March 2026 is FY 2025, April 2026 is FY 2026.
    const month = now.getMonth(); // 0 = Jan, 1 = Feb, 2 = Mar, 3 = Apr
    const year = now.getFullYear();
    const currentYear = (month < 3 ? year - 1 : year).toString();
    const results = [];

    const startDateStr = firstDay.toISOString().split("T")[0] + "T00:00:00Z";
    const endDateStr = lastDay.toISOString().split("T")[0] + "T23:59:59Z";

    for (const user of users) {
      // Calculate tenure in months
      const createdAt = new Date(user.created_at);
      const diffYears = now.getFullYear() - createdAt.getFullYear();
      const diffMonths = now.getMonth() - createdAt.getMonth();
      const tenureMonths = diffYears * 12 + diffMonths;

      // Fetch attendance logs for the user in the last month
      const { data: logs, error: logsError } = await supabase
        .from("attendance_logs")
        .select("check_in")
        .eq("user_id", user.id)
        .gte("check_in", startDateStr)
        .lte("check_in", endDateStr);

      if (logsError) {
        console.error(`Error fetching attendance logs for user ${user.id}:`, logsError);
        continue;
      }

      // Count unique check-in days
      const uniqueDays = new Set<string>();
      if (logs) {
        for (const log of logs) {
          if (log.check_in) {
            uniqueDays.add(log.check_in.split("T")[0]);
          }
        }
      }
      const checkedInDays = uniqueDays.size;
      const attendanceRate = (checkedInDays / workingDays) * 100;

      // Accrual rules calculations
      // Casual Leave: +1.5 if attendance >= 80%, else +1.0
      const clIncrement = attendanceRate >= 80 ? 1.5 : 1.0;
      // Sick Leave: flat +1.0
      const slIncrement = 1.0;
      // Earned Leave: +1.0 if tenure > 6 months and attendance rate >= 90%
      const elIncrement = (tenureMonths > 6 && attendanceRate >= 90) ? 1.0 : 0.0;

      const accruals = [
        { type: "casual", increment: clIncrement, cap: 18.0 },
        { type: "sick", increment: slIncrement, cap: 12.0 },
        { type: "earned", increment: elIncrement, cap: 15.0 },
        { type: "paid", increment: 1.0, cap: 12.0 },
      ];

      const userAccrued = [];

      for (const item of accruals) {
        if (item.increment === 0) continue;

        // Fetch existing leave balance row
        const { data: existing, error: existError } = await supabase
          .from("leave_balances")
          .select("id, total_allocated")
          .eq("user_id", user.id)
          .eq("leave_type", item.type)
          .eq("fiscal_year", currentYear)
          .maybeSingle();

        if (existError) {
          console.error(`Error fetching leave balance for user ${user.id}:`, existError);
          continue;
        }

        let newTotal = item.increment;
        if (existing) {
          newTotal = Math.min(item.cap, Number(existing.total_allocated) + item.increment);
          const { error: updateError } = await supabase
            .from("leave_balances")
            .update({
              total_allocated: newTotal,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existing.id);

          if (updateError) {
            console.error(`Failed to update leave balance for user ${user.id}:`, updateError);
          } else {
            userAccrued.push({ type: item.type, added: item.increment, newTotal });
          }
        } else {
          newTotal = Math.min(item.cap, item.increment);
          const { error: insertError } = await supabase
            .from("leave_balances")
            .insert({
              user_id: user.id,
              leave_type: item.type,
              fiscal_year: currentYear,
              total_allocated: newTotal,
              used: 0,
              pending: 0,
              carried_forward: 0,
            });

          if (insertError) {
            console.error(`Failed to insert leave balance for user ${user.id}:`, insertError);
          } else {
            userAccrued.push({ type: item.type, added: item.increment, newTotal });
          }
        }
      }

      results.push({
        userId: user.id,
        fullName: user.full_name,
        attendanceRate: attendanceRate.toFixed(2) + "%",
        tenureMonths,
        accrued: userAccrued,
      });
    }

    return new Response(JSON.stringify({ success: true, processedCount: users.length, details: results }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    console.error("[Leave Accrual Error]:", error);
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      headers: { "Content-Type": "application/json" },
      status: 500,
    });
  }
});
