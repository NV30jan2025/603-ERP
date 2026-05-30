import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/auth/authorization";
import { differenceInHours, parseISO, eachDayOfInterval, isSunday, isSaturday, format, subMonths } from "date-fns";

/**
 * Get period start and end dates for the payroll cycle (10th of previous month to 9th of current month)
 */
export function getPayrollPeriod(year: number, month: number) {
  // Month is 1-indexed (1 = Jan, 12 = Dec)
  // Period starts on 10th of (month - 1) and ends on 9th of month
  const currentMonthDate = new Date(year, month - 1, 9);
  const prevMonthDate = subMonths(currentMonthDate, 1);
  
  const periodStart = new Date(prevMonthDate.getFullYear(), prevMonthDate.getMonth(), 10);
  const periodEnd = new Date(year, month - 1, 9);
  
  return {
    periodStart: format(periodStart, "yyyy-MM-dd"),
    periodEnd: format(periodEnd, "yyyy-MM-dd"),
    periodStartObj: periodStart,
    periodEndObj: periodEnd
  };
}

/**
 * Calculate payroll metrics and generate a draft payroll record for a single employee
 */
export async function calculateEmployeePayroll(userId: string, year: number, month: number) {
  const supabase = await createClient();
  
  const { periodStart, periodEnd, periodStartObj, periodEndObj } = getPayrollPeriod(year, month);
  
  // 1. Fetch employee profile and base salary
  const { data: profile } = await supabase
    .from("employee_profiles")
    .select("*, users(*)")
    .eq("user_id", userId)
    .maybeSingle();
    
  const baseSalary = Number(profile?.salary ?? 0);
  
  // 2. Calculate working days (Mon-Sat, excluding Sundays)
  const allDays = eachDayOfInterval({ start: periodStartObj, end: periodEndObj });
  const workingDaysList = allDays.filter(day => !isSunday(day));
  const workingDaysCount = workingDaysList.length;
  
  // 3. Fetch attendance logs for the period
  const { data: attendanceLogs } = await supabase
    .from("attendance_logs")
    .select("*")
    .eq("user_id", userId)
    .gte("date", periodStart)
    .lte("date", periodEnd);
    
  const attendanceMap = new Map<string, any>();
  (attendanceLogs ?? []).forEach(log => {
    attendanceMap.set(log.date, log);
  });
  
  // 4. Fetch approved leaves for the period
  const { data: approvedLeaves } = await supabase
    .from("leave_requests")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "approved")
    .or(`start_date.lte.${periodEnd},end_date.gte.${periodStart}`);
    
  // Map leave days that fall within this cycle
  const leaveDaysSet = new Set<string>();
  (approvedLeaves ?? []).forEach(leave => {
    const leaveStart = new Date(Math.max(new Date(leave.start_date).getTime(), periodStartObj.getTime()));
    const leaveEnd = new Date(Math.min(new Date(leave.end_date).getTime(), periodEndObj.getTime()));
    if (leaveStart <= leaveEnd) {
      const days = eachDayOfInterval({ start: leaveStart, end: leaveEnd });
      days.forEach(d => {
        if (!isSunday(d)) {
          leaveDaysSet.add(format(d, "yyyy-MM-dd"));
        }
      });
    }
  });
  
  // 5. Compute metrics day-by-day
  let presentDays = 0;
  let lateDays = 0;
  let totalOvertimeHours = 0;
  let totalUnderHours = 0;
  
  workingDaysList.forEach(day => {
    const dateStr = format(day, "yyyy-MM-dd");
    const att = attendanceMap.get(dateStr);
    
    if (att && att.check_in) {
      presentDays++;
      if (att.status === "late") {
        lateDays++;
      }
      
      // Calculate worked hours if checked out
      if (att.check_out) {
        const checkInTime = parseISO(att.check_in);
        const checkOutTime = parseISO(att.check_out);
        const workedHours = Math.max(0, (checkOutTime.getTime() - checkInTime.getTime()) / 3600000);
        
        // Define required hours based on weekday (9h) vs Saturday (5h)
        const requiredHours = isSaturday(day) ? 5 : 9;
        
        if (workedHours > requiredHours) {
          totalOvertimeHours += (workedHours - requiredHours);
        } else if (workedHours < requiredHours) {
          totalUnderHours += (requiredHours - workedHours);
        }
      } else {
        // Checked in but no check-out count as full under-hours for that day
        const requiredHours = isSaturday(day) ? 5 : 9;
        totalUnderHours += requiredHours;
      }
    }
  });
  
  const leaveDaysCount = leaveDaysSet.size;
  // Absent days: working days where the user was neither present nor on approved leave
  const absentDaysCount = Math.max(0, workingDaysCount - presentDays - leaveDaysCount);
  
  // 6. Net Overtime hours calculation (overtime offset under-hours)
  const netOvertimeHours = Math.max(0, totalOvertimeHours - totalUnderHours);
  
  // 7. Calculate Deductions & Additions
  // Prorated absent days deduction
  const dailyRate = workingDaysCount > 0 ? (baseSalary / workingDaysCount) : 0;
  const absentDeduction = absentDaysCount * dailyRate;
  
  // Overtime rate: 1.5x base hourly rate
  const hourlyRate = workingDaysCount > 0 ? (dailyRate / 9) : 0; // standard 9hr day base
  const overtimePay = netOvertimeHours * hourlyRate * 1.5;
  
  const totalDeductions = absentDeduction;
  const totalAdditions = overtimePay;
  
  const netPay = Math.max(0, baseSalary + totalAdditions - totalDeductions);
  
  // 8. Find existing record to update, or create a new draft
  const { data: existingRecord } = await supabase
    .from("payroll_records")
    .select("id")
    .eq("user_id", userId)
    .eq("period_start", periodStart)
    .eq("period_end", periodEnd)
    .maybeSingle();
    
  const payload = {
    user_id: userId,
    period_start: periodStart,
    period_end: periodEnd,
    base_salary: baseSalary,
    total_deductions: totalDeductions,
    total_additions: totalAdditions,
    net_pay: netPay,
    working_days: workingDaysCount,
    present_days: presentDays,
    leave_days: leaveDaysCount,
    absent_days: absentDaysCount,
    late_days: lateDays,
    overtime_hours: netOvertimeHours,
    status: "calculated",
    metadata: {
      calculated_at: new Date().toISOString(),
      total_overtime_hours: totalOvertimeHours,
      total_under_hours: totalUnderHours,
      absent_deduction: absentDeduction,
      overtime_pay: overtimePay,
      daily_rate: dailyRate,
      hourly_rate: hourlyRate
    }
  };
  
  let result;
  if (existingRecord) {
    const { data, error } = await supabase
      .from("payroll_records")
      .update(payload)
      .eq("id", existingRecord.id)
      .select()
      .single();
    if (error) throw error;
    result = data;
  } else {
    const { data, error } = await supabase
      .from("payroll_records")
      .insert(payload)
      .select()
      .single();
    if (error) throw error;
    result = data;
  }
  
  return result;
}

/**
 * Generate monthly payroll for all active employees for a given cycle
 */
export async function generateMonthlyPayroll(year: number, month: number) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  await requirePermission(session.user.role, "payroll:create");
  
  const supabase = await createClient();
  
  // Get all active employees
  const { data: employees, error } = await supabase
    .from("users")
    .select("id, role, is_active")
    .eq("role", "employee")
    .eq("is_active", true);
    
  if (error) throw error;
  if (!employees || employees.length === 0) {
    return { success: true, count: 0, message: "No active employees found to generate payroll." };
  }
  
  const results = [];
  for (const emp of employees) {
    try {
      const rec = await calculateEmployeePayroll(emp.id, year, month);
      results.push(rec);
    } catch (e) {
      console.error(`Failed to calculate payroll for user ${emp.id}:`, e);
    }
  }
  
  return {
    success: true,
    count: results.length,
    message: `Successfully calculated and generated payroll drafts for ${results.length} employees.`
  };
}
