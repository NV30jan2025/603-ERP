import { createAdminClient } from "@/lib/supabase/admin";
import { getSession } from "@/lib/auth/session";
import { requirePermission } from "@/lib/auth/authorization";
import { 
  canPerformAction,
  getAllModules, 
  getModulePermissions, 
  parsePermission,
  expandActionToFrontend
} from "@/lib/auth/permission-engine";
import { ROLE_PERMISSIONS, type Permission, type UserRole } from "@/types";

/**
 * Maps frontend permission actions to database-compliant actions.
 * Database schema enforces: ('view', 'create', 'edit', 'delete', 'approve', 'assign', 'export')
 * Frontend types use: ('read', 'create', 'update', 'delete', 'approve', 'assign', 'export', 'self', 'analytics', etc.)
 */
function mapActionToDb(action: string): string {
  const mapping: Record<string, string> = {
    "read": "view",
    "update": "edit",
    "view": "view",
    "edit": "edit",
    "self": "view",
    "analytics": "view",
    "access": "view",
    "view_history": "view",
    "execute_actions": "create",
    "admin": "view",
    "pin": "edit",
    "resolve": "edit",
    "finalize": "approve",
    "execute": "create"
  };
  return mapping[action] || action;
}

function mapActionToFrontend(action: string): string {
  const mapping: Record<string, string> = {
    "view": "read",
    "edit": "update"
  };
  return mapping[action] || action;
}



export async function getAuditLogs(options?: {
  entityType?: string;
  userId?: string;
  limit?: number;
}) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  // Check permission
  if (!canPerformAction(session.user.role, "audit:read", "system")) {
    throw new Error("Forbidden");
  }

  const supabase = createAdminClient();
  let query = supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false });

  if (options?.entityType) {
    query = query.eq("entity_type", options.entityType);
  }
  if (options?.userId) {
    query = query.eq("user_id", options.userId);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data: logs, error } = await query;
  if (error) throw new Error(error.message);
  if (!logs || logs.length === 0) return [];

  // Extract unique user_ids
  const userIds = Array.from(new Set(logs.map(l => l.user_id).filter(Boolean)));
  
  let userMap: Record<string, { id: string; full_name: string; email: string }> = {};
  if (userIds.length > 0) {
    const { data: usersData, error: usersError } = await supabase
      .from("users")
      .select("id, full_name, email")
      .in("id", userIds);
    
    if (!usersError && usersData) {
      usersData.forEach(u => {
        userMap[u.id] = u;
      });
    }
  }

  return logs.map(l => ({
    ...l,
    user: l.user_id ? (userMap[l.user_id] || null) : null
  }));
}

export async function getSecurityEvents() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  if (!canPerformAction(session.user.role, "security:read", "system")) {
    throw new Error("Forbidden");
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("security_events")
    .select(`
      *,
      user:users(id, full_name, email)
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function getModuleAccessLogs() {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  if (!canPerformAction(session.user.role, "audit:read", "system")) {
    throw new Error("Forbidden");
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("module_access_logs")
    .select(`
      *,
      user:users(id, full_name, email)
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) throw new Error(error.message);
  return data || [];
}


export async function getSystemSettings() {
  try {
    const session = await getSession();
    if (!session) throw new Error("Unauthorized");

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("*")
      .order("key");

    if (error) {
      // Handle missing table or schema cache issues
      const isMissingTable = error.code === '42P01' || 
                            error.message?.includes("system_settings") || 
                            error.message?.includes("schema cache");
      
      if (isMissingTable) {
        return {
          data: [
            { key: 'feature_leaves', value: { enabled: true }, description: 'Global toggle for leave management system' },
            { key: 'feature_payroll', value: { enabled: true }, description: 'Global toggle for payroll processing' },
            { key: 'maintenance_mode', value: { enabled: false, message: 'System is undergoing maintenance.' }, description: 'Global maintenance mode switch' }
          ],
          migrationRequired: true
        };
      }
      throw new Error(error.message);
    }
    return { data: data || [], migrationRequired: false };
  } catch (e: any) {
    console.error("Error fetching system settings:", e);
    return {
      data: [
        { key: 'feature_leaves', value: { enabled: true }, description: 'Global toggle for leave management system' },
        { key: 'feature_payroll', value: { enabled: true }, description: 'Global toggle for payroll processing' },
        { key: 'maintenance_mode', value: { enabled: false, message: 'System is undergoing maintenance.' }, description: 'Global maintenance mode switch' }
      ],
      migrationRequired: true
    };
  }
}

export async function updateSystemSetting(key: string, value: any) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  if (!canPerformAction(session.user.role, "settings:update", "system")) {
    throw new Error("Forbidden");
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("system_settings")
    .update({ 
      value, 
      updated_at: new Date().toISOString(),
      updated_by: session.user.id 
    })
    .eq("key", key);

  if (error) {
    if (error.code === '42P01' || error.message?.includes("system_settings")) {
      throw new Error("Database table 'system_settings' is missing. Please run the SQL migration in your Supabase dashboard.");
    }
    throw new Error(error.message);
  }
  return { success: true };
}

export async function isFeatureEnabled(key: string): Promise<boolean> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("system_settings")
      .select("value")
      .eq("key", key)
      .single();

    if (error || !data) return true; // Default to true if not found or error
    return (data.value as any).enabled !== false;
  } catch (e) {
    return true; // Fallback to enabled if table is missing
  }
}

/**
 * Search users and employees for command palette
 */
export async function searchUsers(query: string) {
  const session = await getSession();
  if (!session) return [];

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("users")
    .select(`
      id,
      full_name,
      email,
      role,
      avatar_url
    `)
    .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
    .limit(5);

  if (error) {
    console.error("Error searching users:", error);
    return [];
  }

  return data;
}

/**
 * Fetch spatial/occupancy history for locations
 */
export async function getLocationOccupancyHistory(options?: {
  locationId?: string;
  limit?: number;
}) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");

  // Check permission
  if (!canPerformAction(session.user.role, "audit:read", "system")) {
    throw new Error("Forbidden");
  }

  const supabase = createAdminClient();
  let query = supabase
    .from("location_capacity_history")
    .select(`
      *,
      location:locations(id, name),
      user:users!changed_by(id, full_name, email)
    `)
    .order("created_at", { ascending: false });

  if (options?.locationId && options.locationId !== "all") {
    query = query.eq("location_id", options.locationId);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

// -- End of core system actions --

/**
 * Fetch permission catalog from DB with fallback to static definitions
 */
export async function getPermissionsCatalog() {
  const session = await getSession();
  if (!session) return [];

  try {
    await requirePermission(session.user.role, "settings:read");
  } catch (e) {
    return [];
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("permissions")
    .select("module, action")
    .eq("is_active", true)
    .order("module", { ascending: true })
    .order("action", { ascending: true });

  const dbPerms: { module: string; action: string }[] = [];
  if (data) {
    for (const p of data) {
      if (p && p.module && p.action) {
        const expandedActions = expandActionToFrontend(p.action);
        for (const extAction of expandedActions) {
          dbPerms.push({
            module: p.module,
            action: extAction
          });
        }
      }
    }
  }

  const staticPerms: { module: string; action: string }[] = [];
  const seen = new Set<string>();

  const modules = getAllModules();
  
  // Hardcoded fallback modules if dynamic extraction fails
  const fallbackModules = ["users", "employees", "tasks", "attendance", "leaves", "payments", "invoices", "approvals", "reports", "settings", "audit", "assets", "communications", "escalations", "payroll", "performance", "analytics", "notifications", "whatsapp_logs", "leave_accrual", "occupancy_forecast", "api_keys", "yocc"];
  const finalModules = modules.length > 0 ? modules : fallbackModules;
  
  const commonActions = ["read", "create", "update", "delete", "approve", "export"];

  for (const module of finalModules) {
    const perms = getModulePermissions(module);
    if (perms.length > 0) {
      for (const p of perms) {
        const key = p;
        if (seen.has(key)) continue;
        seen.add(key);
        staticPerms.push(parsePermission(p));
      }
    } else {
      // If module has no perms in ROLE_PERMISSIONS, add common ones for discovery
      for (const action of commonActions) {
        const key = `${module}:${action}`;
        if (seen.has(key)) continue;
        seen.add(key);
        staticPerms.push({ module, action });
      }
    }
  }

  // Merge: Prioritize static definitions to ensure full catalog visibility
  const catalog = [...staticPerms];
  dbPerms.forEach(dp => {
    const key = `${dp.module}:${dp.action}`;
    if (!seen.has(key)) {
      catalog.push(dp);
      seen.add(key);
    }
  });

  return catalog;
}

/**
 * Fetch role permissions from DB with fallback to static definitions
 */
export async function getRolePermissions() {
  const session = await getSession();
  if (!session) return [];
  
  try {
    await requirePermission(session.user.role, "settings:read");
  } catch (e) {
    return [];
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("role_permissions")
    .select(`
      role,
      permission:permissions(module, action)
    `);

  if (error || !data || data.length === 0) {
    const mappings: any[] = [];
    const roles: UserRole[] = ["main_admin", "director", "manager", "hr", "community_manager", "employee", "client"];
    
    for (const role of roles) {
      const perms = ROLE_PERMISSIONS[role] || [];
      for (const p of perms) {
        const { module, action } = parsePermission(p);
        mappings.push({
          role,
          permission: { module, action }
        });
      }
    }
    return mappings;
  }
  
  const mappings: any[] = [];
  for (const m of data) {
    const perm = m.permission as any;
    if (perm && perm.module && perm.action) {
      const expandedActions = expandActionToFrontend(perm.action);
      for (const extAction of expandedActions) {
        mappings.push({
          role: m.role,
          permission: {
            module: perm.module,
            action: extAction
          }
        });
      }
    }
  }
  return mappings;
}

/**
 * Toggle role permission in DB
 */
export async function toggleRolePermission(role: string, module: string, action: string, enabled: boolean) {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  
  await requirePermission(session.user.role, "settings:update");
  const supabase = createAdminClient();

  // 1. Resolve exact permission signature (with action mapping)
  const dbAction = mapActionToDb(action);
  let { data: perm, error: permError } = await supabase
    .from("permissions")
    .select("id")
    .eq("module", module)
    .eq("action", dbAction)
    .maybeSingle();

  if (!perm) {
    // Attempt registration if missing
    const { data: newPerm, error: createError } = await supabase
      .from("permissions")
      .insert({ 
        module, 
        action: dbAction, 
        description: `Auto-registered for ${module}`,
        is_active: true 
      })
      .select("id")
      .single();
    
    if (createError) {
      // Check if it's a constraint violation
      if (createError.code === '23514') {
        throw new Error(`DB Architecture Violation: Action '${action}' (mapped to '${dbAction}') is not permitted by current schema constraints. Contact System Architect.`);
      }
      throw new Error(`Permission Registration Failure: ${createError.message}`);
    }
    perm = newPerm;
  }


  if (!perm) throw new Error("Authorization Mesh Desync: Could not identify permission signature");

  if (enabled) {
    const { error } = await supabase
      .from("role_permissions")
      .insert({
        role,
        permission_id: perm.id,
        granted_by: session.user.id
      });
    if (error && error.code !== '23505') throw error;
  } else {
    const { error } = await supabase
      .from("role_permissions")
      .delete()
      .eq("role", role)
      .eq("permission_id", perm.id);
    if (error) throw error;
  }

  return { success: true };
}
