// ============================================
// Authorization Helpers
// ============================================
import { getSession, type SessionData } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  hasPermission,
  requirePermission,
  getScopedLocationId,
  canAccessLocation,
  canAssignTasks,
  canReviewReports,
  canViewOperationalAnalytics,
  canManagePayments,
  canApproveLeaves,
  canCheckInAttendance,
  canManageRole,
  requireManageRole,
  getApprovalChainRoles,
  canApproveFor,
} from "@/lib/auth/permissions";
import type { Permission, UserRole } from "@/types";

export type { SessionData };

export async function requireSession(): Promise<SessionData> {
  const session = await getSession();
  if (!session?.user?.id || !session.user.email) {
    throw new Error("Unauthorized");
  }

  const supabase = createAdminClient();
  const { data: user, error } = await supabase
    .from("users")
    .select("id, email, full_name, role, location_id, avatar_url, force_password_reset, is_active")
    .eq("id", session.user.id)
    .eq("email", session.user.email)
    .is("deleted_at", null)
    .single();

  if (error || !user || !user.is_active) {
    throw new Error("Unauthorized");
  }

  return {
    ...session,
    user: {
      id: user.id,
      email: user.email,
      name: user.full_name,
      role: user.role as UserRole,
      locationId: user.location_id,
      avatarUrl: user.avatar_url,
      forcePasswordReset: user.force_password_reset,
    },
  };
}

// Re-export everything used by existing action files
export {
  hasPermission,
  requirePermission,
  getScopedLocationId,
  canAccessLocation,
  canAssignTasks,
  canReviewReports,
  canViewOperationalAnalytics,
  canManagePayments,
  canApproveLeaves,
  canCheckInAttendance,
  canManageRole,
  requireManageRole,
  getApprovalChainRoles,
  canApproveFor,
};
