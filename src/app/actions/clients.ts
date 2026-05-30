

import { createAdminClient } from "@/lib/supabase/admin";
import { type DbClient } from "@/types";
import { getSession } from "@/lib/auth/session";

/**
 * Fetch clients with user and location details
 */
export async function getClients() {
  const supabase = createAdminClient();
  
  const { data, error } = await supabase
    .from("clients")
    .select(`
      *,
      users (*),
      locations (*)
    `)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching clients:", error);
    return [];
  }

  return data || [];
}

/**
 * Create a new client record
 * Note: This assumes the user already exists or is handled separately
 */
export async function createClient(clientData: any) {
  const supabase = createAdminClient();
  const session = await getSession();

  if (!session) throw new Error("Unauthorized");

  const { data, error } = await supabase
    .from("clients")
    .insert({
      ...clientData,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating client:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "create",
    entity_type: "client",
    entity_id: data.id,
    new_values: data,
  });

  return data;
}

/**
 * Update an existing client
 */
export async function updateClient(id: string, clientData: any) {
  const supabase = createAdminClient();
  const session = await getSession();

  if (!session) throw new Error("Unauthorized");

  const { data: oldData } = await supabase
    .from("clients")
    .select("*")
    .eq("id", id)
    .single();

  const { data, error } = await supabase
    .from("clients")
    .update(clientData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating client:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "update",
    entity_type: "client",
    entity_id: id,
    old_values: oldData,
    new_values: data,
  });

  return data;
}

/**
 * Soft delete a client
 */
export async function deleteClient(id: string) {
  const supabase = createAdminClient();
  const session = await getSession();

  if (!session) throw new Error("Unauthorized");

  const { error } = await supabase
    .from("clients")
    .update({ 
      deleted_at: new Date().toISOString(),
      is_active: false 
    })
    .eq("id", id);

  if (error) {
    console.error("Error deleting client:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "delete",
    entity_type: "client",
    entity_id: id,
  });

  return { success: true };
}
