// ============================================
// Permission Checking Utilities
// ============================================
// Re-exports from the centralized permission engine.
// This file is kept for backward compatibility — all existing
// imports of `hasPermission`, `canManageRole`, etc. continue to work.
// ============================================

export {
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
  isRoleHigherOrEqual,
  canManageRole,
  getManageableRoles,
  canAccessModule,
  requirePermission,
  requireManageRole,
  getScopedLocationId,
  canAccessLocation,
  canAssignTasks,
  canReviewReports,
  canViewOperationalAnalytics,
  canManagePayments,
  canApproveLeaves,
  canCheckInAttendance,
  getApprovalChainRoles,
  canApproveFor,
  getPermissionSummary,
  getAllModules,
  getModulePermissions,
  parsePermission,
  getRoleLevel,
} from "./permission-engine";

export type { SessionUser, PermissionModule, PermissionAction } from "./permission-engine";
