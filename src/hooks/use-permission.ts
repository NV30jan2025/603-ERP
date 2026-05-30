// ============================================
// usePermission Hook — Phase 4 RBAC
// ============================================
// Provides permission checks within React components using
// the current session user's role from AuthProvider.
// ============================================

import { useMemo } from "react";
import { useSession } from "@/components/auth-provider";
import {
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
  canAccessModule,
  canManageRole,
  isRoleHigherOrEqual,
  getManageableRoles,
  canManagePayments,
  canApproveLeaves,
  canCheckInAttendance,
  getPermissionSummary,
  canApproveFor,
} from "@/lib/auth/permissions";
import type { Permission, UserRole } from "@/types";

export function usePermission() {
  const { data } = useSession();
  const role = data?.user?.role as UserRole | undefined;

  return useMemo(() => {
    if (!role) {
      return {
        role: undefined,
        can: () => false,
        canAll: () => false,
        canAny: () => false,
        canModule: () => false,
        canManage: () => false,
        isHigherOrEqual: () => false,
        manageableRoles: [] as UserRole[],
        canPayments: false,
        canLeaves: false,
        canCheckIn: false,
        canApprove: () => false,
        summary: {} as Record<string, string[]>,
      };
    }

    return {
      role,
      /** Check single permission */
      can: (permission: Permission) => hasPermission(role, permission),
      /** Check ALL permissions */
      canAll: (permissions: Permission[]) => hasAllPermissions(role, permissions),
      /** Check ANY of the permissions */
      canAny: (permissions: Permission[]) => hasAnyPermission(role, permissions),
      /** Check if user can access a module at all */
      canModule: (module: string) => canAccessModule(role, module),
      /** Check if user can manage a target role */
      canManage: (targetRole: UserRole) => canManageRole(role, targetRole),
      /** Check if user's role is >= target */
      isHigherOrEqual: (targetRole: UserRole) => isRoleHigherOrEqual(role, targetRole),
      /** Get roles this user can manage */
      manageableRoles: getManageableRoles(role),
      /** Quick helpers for common checks */
      canPayments: canManagePayments(role),
      canLeaves: canApproveLeaves(role),
      canCheckIn: canCheckInAttendance(role),
      /** Check if this role can approve for a requester role */
      canApprove: (requesterRole: UserRole) => canApproveFor(role, requesterRole),
      /** Get permission summary grouped by module */
      summary: getPermissionSummary(role),
    };
  }, [role]);
}
