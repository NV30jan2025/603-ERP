

import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { type DbAsset } from "@/types";
import { getSession } from "@/lib/auth/session";

/**
 * Fetch assets with location details
 */
export async function getAssets() {
  const supabase = createAdminClient();
  
  const { data, error } = await supabase
    .from("assets")
    .select(`
      *,
      locations (*)
    `)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching assets:", error);
    return [];
  }

  return data;
}

/**
 * Create a new asset record
 */
export async function createAsset(assetData: Partial<DbAsset>) {
  const supabase = createAdminClient();
  const session = await getSession();

  if (!session) throw new Error("Unauthorized");

  const { data, error } = await supabase
    .from("assets")
    .insert({
      ...assetData,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating asset:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "create",
    entity_type: "asset",
    entity_id: data.id,
    new_values: data,
  });

  revalidatePath("/dashboard/assets");
  revalidatePath("/dashboard");
  return data;
}

/**
 * Update an existing asset
 */
export async function updateAsset(id: string, assetData: Partial<DbAsset>) {
  const supabase = createAdminClient();
  const session = await getSession();

  if (!session) throw new Error("Unauthorized");

  const { data: oldData } = await supabase
    .from("assets")
    .select("*")
    .eq("id", id)
    .single();

  const { data, error } = await supabase
    .from("assets")
    .update(assetData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating asset:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "update",
    entity_type: "asset",
    entity_id: id,
    old_values: oldData,
    new_values: data,
  });

  revalidatePath("/dashboard/assets");
  return data;
}

/**
 * Soft delete an asset
 */
export async function deleteAsset(id: string) {
  const supabase = createAdminClient();
  const session = await getSession();

  if (!session) throw new Error("Unauthorized");

  const { error } = await supabase
    .from("assets")
    .update({ 
      deleted_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    console.error("Error deleting asset:", error);
    throw new Error(error.message);
  }

  // Create audit log
  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "delete",
    entity_type: "asset",
    entity_id: id,
  });

  revalidatePath("/dashboard/assets");
  revalidatePath("/dashboard");
  return { success: true };
}
