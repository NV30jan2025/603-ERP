

import { createAdminClient } from "@/lib/supabase/admin";

import { type DbEmployee } from "@/types";
import { getSession } from "@/lib/auth/session";

/**
 * Fetch employees with user and location details
 */
export async function getEmployees() {
  const supabase = createAdminClient();
  
  const { data, error } = await supabase
    .from("employees")
    .select(`
      *,
      users (*),
      locations (*)
    `)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching employees:", error);
    return [];
  }

  return data;
}

/**
 * Create a new employee record
 */
export async function createEmployee(employeeData: any) {
  const supabase = createAdminClient();
  const session = await getSession();

  if (!session) throw new Error("Unauthorized");

  const { data, error } = await supabase
    .from("employees")
    .insert({
      ...employeeData,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating employee:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "create",
    entity_type: "employee",
    entity_id: data.id,
    new_values: data,
  });


  return data;
}

/**
 * Update an existing employee
 */
export async function updateEmployee(id: string, employeeData: any) {
  const supabase = createAdminClient();
  const session = await getSession();

  if (!session) throw new Error("Unauthorized");

  const { data: oldData } = await supabase
    .from("employees")
    .select("*")
    .eq("id", id)
    .single();

  const { data, error } = await supabase
    .from("employees")
    .update(employeeData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating employee:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "update",
    entity_type: "employee",
    entity_id: id,
    old_values: oldData,
    new_values: data,
  });


  return data;
}

/**
 * Soft delete an employee
 */
export async function deleteEmployee(id: string) {
  const supabase = createAdminClient();
  const session = await getSession();

  if (!session) throw new Error("Unauthorized");

  const { error } = await supabase
    .from("employees")
    .update({ 
      deleted_at: new Date().toISOString(),
      is_active: false 
    })
    .eq("id", id);

  if (error) {
    console.error("Error deleting employee:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "delete",
    entity_type: "employee",
    entity_id: id,
  });


  return { success: true };
}
