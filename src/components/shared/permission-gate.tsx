// ============================================
// PermissionGate — Conditional Rendering
// ============================================
// Renders children only if the current user has
// the required permission(s). Replaces scattered
// hasPermission checks in JSX.
// ============================================

import type { ReactNode } from "react";
import { usePermission } from "@/hooks/use-permission";
import type { Permission, UserRole } from "@/types";

interface PermissionGateProps {
  /** Single permission required */
  permission?: Permission;
  /** ALL permissions required */
  permissions?: Permission[];
  /** ANY of these permissions */
  anyPermission?: Permission[];
  /** Minimum role level */
  minRole?: UserRole;
  /** What to render when access is denied */
  fallback?: ReactNode;
  /** Children to render when access is granted */
  children: ReactNode;
}

/**
 * Conditionally renders children based on the current user's permissions.
 *
 * @example
 * // Single permission
 * <PermissionGate permission="payments:approve">
 *   <ApproveButton />
 * </PermissionGate>
 *
 * @example
 * // Any of multiple permissions
 * <PermissionGate anyPermission={["payments:read", "invoices:read"]}>
 *   <FinanceSection />
 * </PermissionGate>
 *
 * @example
 * // With fallback
 * <PermissionGate permission="hr:delete" fallback={<p>Access Denied</p>}>
 *   <DeleteEmployeeButton />
 * </PermissionGate>
 */
export function PermissionGate({
  permission,
  permissions,
  anyPermission,
  minRole,
  fallback = null,
  children,
}: PermissionGateProps) {
  const { can, canAll, canAny, isHigherOrEqual } = usePermission();

  let hasAccess = true;

  if (permission) {
    hasAccess = hasAccess && can(permission);
  }

  if (permissions && permissions.length > 0) {
    hasAccess = hasAccess && canAll(permissions);
  }

  if (anyPermission && anyPermission.length > 0) {
    hasAccess = hasAccess && canAny(anyPermission);
  }

  if (minRole) {
    hasAccess = hasAccess && isHigherOrEqual(minRole);
  }

  if (!hasAccess) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Standard "Access Denied" fallback component.
 * Used as the fallback for PermissionGate across all pages.
 */
export function AccessDenied() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-center px-4">
      <div className="rounded-full bg-destructive/10 p-4">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-destructive"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
        </svg>
      </div>
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Access Denied</h2>
        <p className="text-muted-foreground mt-1">
          You don&apos;t have permission to view this page. Contact your administrator
          if you believe this is an error.
        </p>
      </div>
    </div>
  );
}
