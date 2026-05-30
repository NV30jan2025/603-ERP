// ============================================
// Phase 4: Centralized Permission Engine
// ============================================
// Replaces scattered hasPermission checks with a centralized,
// extensible engine. Supports role + user-level overrides, module
// extraction, and hierarchy-aware authorization.
// ============================================

import {
  type UserRole,
  type Permission,
  ROLE_PERMISSIONS,
  ROLE_HIERARCHY,
} from "@/types";
import { createClient } from "@/lib/supabase/client";

// ─── Active User Permissions State & Dynamic Sync ──────────────────
let activeUserPermissions: string[] = [];

export function getActiveUserPermissions(): string[] {
  return activeUserPermissions;
}

export function setActiveUserPermissions(permissions: string[]) {
  activeUserPermissions = permissions;
}

export function expandActionToFrontend(action: string): string[] {
  const mapping: Record<string, string[]> = {
    "view": ["read", "view", "self", "analytics", "access", "view_history", "admin"],
    "edit": ["update", "edit", "pin", "resolve"],
    "create": ["create", "execute", "execute_actions"],
    "approve": ["approve", "finalize"]
  };
  return mapping[action] || [action];
}

export async function fetchUserPermissions(userId: string, role: UserRole): Promise<string[]> {
  try {
    const supabase = createClient();
    
    // Fetch role permissions
    const { data: roleData, error: roleError } = await supabase
      .from("role_permissions")
      .select(`
        permission:permissions(module, action)
      `)
      .eq("role", role);

    if (roleError) {
      console.warn("Error fetching role permissions from DB, using fallback static permissions:", roleError);
      return ROLE_PERMISSIONS[role] || [];
    }

    const fetchedPerms: string[] = [];
    if (roleData) {
      for (const item of roleData) {
        const perm = (item as any).permission;
        if (perm && perm.module && perm.action) {
          const expandedActions = expandActionToFrontend(perm.action);
          for (const extAction of expandedActions) {
            fetchedPerms.push(`${perm.module}:${extAction}`);
          }
        }
      }
    }

    // Fetch user permissions overrides
    try {
      const { data: userData, error: userError } = await supabase
        .from("user_permissions")
        .select(`
          permission:permissions(module, action),
          granted
        `)
        .eq("user_id", userId);

      if (!userError && userData) {
        for (const item of userData) {
          const perm = (item as any).permission;
          const granted = (item as any).granted;
          if (perm && perm.module && perm.action) {
            const expandedActions = expandActionToFrontend(perm.action);
            for (const extAction of expandedActions) {
              const permStr = `${perm.module}:${extAction}`;
              if (granted) {
                fetchedPerms.push(permStr);
              } else {
                const index = fetchedPerms.indexOf(permStr);
                if (index > -1) {
                  fetchedPerms.splice(index, 1);
                }
              }
            }
          }
        }
      }
    } catch (e) {
      // user_permissions table check failed or skipped
    }

    if (fetchedPerms.length === 0) {
      return ROLE_PERMISSIONS[role] || [];
    }

    return Array.from(new Set(fetchedPerms));
  } catch (e) {
    console.error("fetchUserPermissions failed, using static fallback:", e);
    return ROLE_PERMISSIONS[role] || [];
  }
}


// ─── Module / Action extraction ──────────────────────────────────
export type PermissionModule = Permission extends `${infer M}:${string}` ? M : never;
export type PermissionAction = Permission extends `${string}:${infer A}` ? A : never;

/**
 * Parse a permission string into module and action parts.
 */
export function parsePermission(permission: Permission): { module: string; action: string } {
  const [module, action] = permission.split(":") as [string, string];
  return { module, action };
}

/**
 * Get all permissions for a given module.
 */
export function getModulePermissions(module: string): Permission[] {
  const allPerms = new Set<Permission>();
  for (const perms of Object.values(ROLE_PERMISSIONS)) {
    for (const p of perms) {
      if (p.startsWith(`${module}:`)) {
        allPerms.add(p);
      }
    }
  }
  return Array.from(allPerms);
}

/**
 * Get all unique modules defined in the permission system.
 */
export function getAllModules(): string[] {
  const modules = new Set<string>();
  for (const perms of Object.values(ROLE_PERMISSIONS)) {
    for (const p of perms) {
      modules.add(parsePermission(p).module);
    }
  }
  return Array.from(modules).sort();
}

// ─── Core Permission Checks ─────────────────────────────────────

/**
 * Check if a role has a specific permission.
 * The static ROLE_PERMISSIONS map is the source of truth.
 */
export function hasPermission(role: UserRole, permission: Permission): boolean {
  if (activeUserPermissions.length > 0) {
    return activeUserPermissions.includes(permission);
  }
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Check if a role can perform a specific action.
 * This is a wrapper around hasPermission that supports an optional module context
 * used by some parts of the application.
 */
export function canPerformAction(role: UserRole, permission: Permission, _module?: string): boolean {
  return hasPermission(role, permission);
}

/**
 * Check if a role has ALL of the specified permissions.
 */
export function hasAllPermissions(role: UserRole, permissions: Permission[]): boolean {
  return permissions.every((p) => hasPermission(role, p));
}

/**
 * Check if a role has ANY of the specified permissions.
 */
export function hasAnyPermission(role: UserRole, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

/**
 * Check if a role can perform ANY action on a module.
 */
export function canAccessModule(role: UserRole, module: string): boolean {
  if (activeUserPermissions.length > 0) {
    return activeUserPermissions.some((p) => p.startsWith(`${module}:`));
  }
  return ROLE_PERMISSIONS[role]?.some((p) => p.startsWith(`${module}:`)) ?? false;
}

// ─── Hierarchy Checks ────────────────────────────────────────────

/**
 * Check if roleA is at the same or higher level than roleB.
 */
export function isRoleHigherOrEqual(roleA: UserRole, roleB: UserRole): boolean {
  return (ROLE_HIERARCHY[roleA] ?? 0) >= (ROLE_HIERARCHY[roleB] ?? 0);
}

/**
 * Check if a role can manage another role (must be strictly higher).
 */
export function canManageRole(managerRole: UserRole, targetRole: UserRole): boolean {
  return (ROLE_HIERARCHY[managerRole] ?? 0) > (ROLE_HIERARCHY[targetRole] ?? 0);
}

/**
 * Get all roles that a given role can manage (strictly lower in hierarchy).
 */
export function getManageableRoles(role: UserRole): UserRole[] {
  const hierarchy = ROLE_HIERARCHY[role] ?? 0;
  return (Object.entries(ROLE_HIERARCHY) as [UserRole, number][])
    .filter(([, level]) => level < hierarchy)
    .map(([r]) => r);
}

/**
 * Get the hierarchy level for a role.
 */
export function getRoleLevel(role: UserRole): number {
  return ROLE_HIERARCHY[role] ?? 0;
}

// ─── Authorization Helpers ───────────────────────────────────────

export interface SessionUser {
  id: string;
  role: UserRole;
  locationId?: string | null;
}

/**
 * Require that the user has a specific permission or throw.
 */
export function requirePermission(role: UserRole, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`Forbidden: missing permission ${permission}`);
  }
}

/**
 * Require that the user can manage the target role or throw.
 */
export function requireManageRole(managerRole: UserRole, targetRole: UserRole): void {
  if (!canManageRole(managerRole, targetRole)) {
    throw new Error(`Forbidden: ${managerRole} cannot manage ${targetRole}`);
  }
}

/**
 * Get the scoped location ID for a user (location-bound roles).
 */
export function getScopedLocationId(user: SessionUser): string | null {
  // Relaxed for Phase 4: Allow all internal roles to see cross-hub data
  // Only restrict if explicitly needed for specific security modules
  if (user.role === "client") {
    return user.locationId ?? null;
  }
  return null;
}

/**
 * Check if a user can access a specific location.
 */
export function canAccessLocation(user: SessionUser, locationId: string | null | undefined): boolean {
  if (!locationId) return true;
  const scoped = getScopedLocationId(user);
  return scoped ? scoped === locationId : true;
}

/**
 * Determine roles that can perform an approval action.
 * The approval chain is: HR → Manager → Director → Main Admin
 * Manager is above HR in every scenario.
 */
export function getApprovalChainRoles(startRole: UserRole): UserRole[] {
  const hierarchy = ROLE_HIERARCHY[startRole] ?? 0;
  return (Object.entries(ROLE_HIERARCHY) as [UserRole, number][])
    .filter(([, level]) => level > hierarchy)
    .sort(([, a], [, b]) => a - b)
    .map(([r]) => r);
}

/**
 * Check if a role can approve for a requester role.
 * Approvers must be strictly higher in hierarchy.
 */
export function canApproveFor(approverRole: UserRole, requesterRole: UserRole): boolean {
  return canManageRole(approverRole, requesterRole);
}

// ─── Module-Specific Helpers ─────────────────────────────────────

/**
 * Check if a role can assign tasks.
 */
export function canAssignTasks(role: UserRole): boolean {
  return hasPermission(role, "tasks:create") || hasPermission(role, "tasks:update");
}

/**
 * Check if a role can review reports.
 */
export function canReviewReports(role: UserRole): boolean {
  return hasPermission(role, "reports:update");
}

/**
 * Check if a role can view operational analytics.
 */
export function canViewOperationalAnalytics(role: UserRole): boolean {
  return hasPermission(role, "dashboard:analytics");
}

/**
 * Check if a role can manage payments (approve/verify).
 */
export function canManagePayments(role: UserRole): boolean {
  return hasPermission(role, "payments:approve");
}

/**
 * Check if a role can manage leaves (approve).
 */
export function canApproveLeaves(role: UserRole): boolean {
  return hasPermission(role, "leaves:approve");
}

/**
 * Check attendance permissions for a role (check-in, view, etc.)
 * Main Admin and Client cannot check in per requirement.
 */
export function canCheckInAttendance(role: UserRole): boolean {
  // Client is not an employee and cannot check in
  if (role === "client") return false;
  return hasPermission(role, "attendance:create");
}

/**
 * Get a summary of all permissions for a role, grouped by module.
 */
export function getPermissionSummary(role: UserRole): Record<string, string[]> {
  const summary: Record<string, string[]> = {};
  const perms = activeUserPermissions.length > 0 ? activeUserPermissions : (ROLE_PERMISSIONS[role] ?? []);
  for (const perm of perms) {
    const { module, action } = parsePermission(perm as Permission);
    if (!summary[module]) summary[module] = [];
    summary[module].push(action);
  }
  return summary;
}
