import { createAdminClient } from "@/lib/supabase/admin";
import { getSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/auth/permissions";

// ---------------------------------------------------------------------------
// Available API scopes
// ---------------------------------------------------------------------------

export const API_SCOPES = [
  { value: 'read:users', label: 'Users', description: 'Read user profiles and directory' },
  { value: 'read:attendance', label: 'Attendance', description: 'Read attendance records' },
  { value: 'read:tasks', label: 'Tasks', description: 'Read task assignments and status' },
  { value: 'read:clients', label: 'Clients', description: 'Read client profiles and data' },
  { value: 'read:leaves', label: 'Leaves', description: 'Read leave requests and balances' },
  { value: 'read:approvals', label: 'Approvals', description: 'Read approval workflows' },
  { value: 'read:analytics', label: 'Analytics', description: 'Read analytics and reports' },
  { value: 'read:payments', label: 'Payments', description: 'Read payment and invoice data' },
] as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function requireAdminSession(action: "read" | "create" | "delete") {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  requirePermission(session.user.role, `api_keys:${action}`);

  return session;
}

// ---------------------------------------------------------------------------
// CRUD Operations
// ---------------------------------------------------------------------------

/**
 * Fetch all API keys with creator and location info.
 */
export async function getApiKeys() {
  const session = await requireAdminSession("read");

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("api_keys")
    .select(`
      *,
      created_by_user:users!created_by(id, full_name, email),
      location:locations(id, name)
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

/**
 * Generate a new API key via the Postgres `generate_api_key` function.
 * The returned `raw_key` is shown once to the user and never stored.
 */
export async function createApiKey(params: {
  label: string;
  scopes: string[];
  locationId?: string | null;
  expiresAt?: string | null;
}) {
  const session = await requireAdminSession("create");

  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc("generate_api_key", {
    p_label: params.label,
    p_scopes: params.scopes,
    p_created_by: session.user.id,
    p_location_id: params.locationId ?? null,
    p_expires_at: params.expiresAt ?? null,
  });

  if (error) throw new Error(error.message);
  return data;
}

/**
 * Soft-revoke an API key by marking it inactive.
 */
export async function revokeApiKey(keyId: string) {
  await requireAdminSession("delete");

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("api_keys")
    .update({ is_active: false })
    .eq("id", keyId);

  if (error) throw new Error(error.message);
  return { success: true };
}

/**
 * Permanently delete an API key record.
 */
export async function deleteApiKey(keyId: string) {
  await requireAdminSession("delete");

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("api_keys")
    .delete()
    .eq("id", keyId);

  if (error) throw new Error(error.message);
  return { success: true };
}

/**
 * Rename an API key.
 */
export async function updateApiKeyLabel(keyId: string, label: string) {
  await requireAdminSession("create");

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("api_keys")
    .update({ label })
    .eq("id", keyId);

  if (error) throw new Error(error.message);
  return { success: true };
}
