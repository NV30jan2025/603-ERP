
import { createClient } from "@/lib/supabase/server";
import { requirePermission, getScopedLocationId } from "@/lib/auth/authorization";
import { getSession } from "@/lib/auth/session";

/**
 * Fetch payroll records (Scoped)
 */
export async function getPayrollRecords(filters?: { status?: string; month?: string; year?: string }) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "payroll:read");
  
  const supabase = await createClient();
  let query = supabase
    .from("payroll_records")
    .select(`
      *,
      user:users!user_id!inner(full_name, email, role, location_id),
      adjustments:payroll_adjustments(*)
    `)
    .order("period_start", { ascending: false });

  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  if (filters?.month && filters?.year) {
    const startDate = `${filters.year}-${filters.month}-01`;
    query = query.eq("period_start", startDate);
  }

  // Self-scoping for employees
  if (session.user.role === "employee") {
    query = query.eq("user_id", session.user.id);
  } else {
    // Location scoping for staff
    const locationId = getScopedLocationId(session.user);
    if (locationId) {
      query = query.eq("user.location_id", locationId);
    }
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

/**
 * Create a payroll adjustment
 */
export async function addPayrollAdjustment(adjustment: {
  payroll_id: string;
  type: 'bonus' | 'deduction' | 'reimbursement' | 'advance' | 'tax' | 'insurance' | 'provident_fund' | 'other';
  category: string;
  amount: number;
  description: string;
}) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "payroll:update");

  const supabase = await createClient();
  
  // 1. Add adjustment
  const { data, error } = await supabase
    .from("payroll_adjustments")
    .insert({
      ...adjustment,
      created_by: session.user.id
    })
    .select()
    .single();

  if (error) throw error;

  // 2. Recalculate net pay in payroll_records
  // This would ideally be a DB trigger, but we can do a simple update here for now
  const { data: payroll } = await supabase
    .from("payroll_records")
    .select("base_salary, total_deductions, total_additions")
    .eq("id", adjustment.payroll_id)
    .single();

  if (payroll) {
    let newDeductions = Number(payroll.total_deductions);
    let newAdditions = Number(payroll.total_additions);

    if (['deduction', 'tax', 'insurance', 'provident_fund'].includes(adjustment.type)) {
      newDeductions += adjustment.amount;
    } else {
      newAdditions += adjustment.amount;
    }

    const netPay = Number(payroll.base_salary) + newAdditions - newDeductions;

    await supabase
      .from("payroll_records")
      .update({
        total_deductions: newDeductions,
        total_additions: newAdditions,
        net_pay: netPay,
        updated_at: new Date().toISOString()
      })
      .eq("id", adjustment.payroll_id);
  }

  return data;
}

/**
 * Update payroll status
 */
export async function updatePayrollStatus(payrollId: string, status: string, notes?: string) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  const supabase = await createClient();
  const updateData: any = {
    status,
    updated_at: new Date().toISOString()
  };

  if (status === 'approved') {
    await requirePermission(session.user.role, "payroll:approve");
    updateData.approved_by = session.user.id;
    updateData.approved_at = new Date().toISOString();
  } else {
    await requirePermission(session.user.role, "payroll:update");
  }

  if (notes) updateData.notes = notes;

  const { error } = await supabase
    .from("payroll_records")
    .update(updateData)
    .eq("id", payrollId);

  if (error) throw error;
  return { success: true };
}

/**
 * Get payroll stats
 */
export async function getPayrollStats() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "payroll:read");
  
  const supabase = await createClient();
  const locationId = getScopedLocationId(session.user);
  
  let payrollRows: Array<{ net_pay: number | string | null; status: string | null }> = [];

  if (locationId) {
    const { data, error } = await supabase
      .from("payroll_records")
      .select("net_pay, status, period_start, user:users!inner(location_id)")
      .eq("user.location_id", locationId);

    if (error) throw error;
    payrollRows = (data ?? []).map((row: any) => ({
      net_pay: row.net_pay,
      status: row.status,
    }));
  } else {
    const { data, error } = await supabase
      .from("payroll_records")
      .select("net_pay, status, period_start");

    if (error) throw error;
    payrollRows = (data ?? []).map((row: any) => ({
      net_pay: row.net_pay,
      status: row.status,
    }));
  }

  const totalPayout = payrollRows.reduce((sum, rec) => sum + Number(rec.net_pay ?? 0), 0);
  const pendingApprovals = payrollRows.filter(rec => rec.status === 'calculated' || rec.status === 'reviewed').length;
  const processedCount = payrollRows.filter(rec => rec.status === 'paid').length;

  return {
    totalPayout,
    pendingApprovals,
    processedCount,
    totalRecords: payrollRows.length
  };
}

export { calculateEmployeePayroll, generateMonthlyPayroll, getPayrollPeriod } from "./payroll-engine";
