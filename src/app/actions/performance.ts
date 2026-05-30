// ============================================
// Performance Actions — Reviews, Goals & KPIs
// ============================================
import { createAdminClient } from "@/lib/supabase/admin";
import { requireSession, requirePermission } from "@/lib/auth/authorization";

// ──────────────────────────────
// PERFORMANCE REVIEWS
// ──────────────────────────────

export async function getPerformanceReviews(options?: { userId?: string; status?: string }) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "performance:view");

  let query = supabase
    .from("performance_reviews")
    .select(`
      *,
      employee:employee_user_id(id, full_name, avatar_url, role),
      reviewer:reviewer_user_id(id, full_name, avatar_url, role)
    `)
    .order("created_at", { ascending: false });

  if (options?.userId) {
    query = query.eq("employee_user_id", options.userId);
  }

  if (options?.status) {
    query = query.eq("status", options.status);
  }

  // Non-admin roles only see their own reviews + reviews they created
  if (!["main_admin", "director", "manager", "hr"].includes(session.user.role)) {
    query = query.or(`employee_user_id.eq.${session.user.id},reviewer_user_id.eq.${session.user.id}`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function createPerformanceReview(input: {
  employee_user_id: string;
  review_period: string;
  review_type?: string;
  overall_rating?: number;
  strengths?: string;
  improvements?: string;
  goals_met?: string;
  goals_missed?: string;
  reviewer_comments?: string;
}) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "performance:create");

  const { data, error } = await supabase
    .from("performance_reviews")
    .insert({
      ...input,
      reviewer_user_id: session.user.id,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updatePerformanceReview(id: string, updates: Record<string, any>) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "performance:update");

  const { data, error } = await supabase
    .from("performance_reviews")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function finalizeReview(id: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "performance:finalize");

  const { data, error } = await supabase
    .from("performance_reviews")
    .update({
      status: "finalized",
      finalized_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ──────────────────────────────
// PERFORMANCE GOALS
// ──────────────────────────────

export async function getPerformanceGoals(userId?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "performance:view");

  const targetUserId = userId || session.user.id;

  const { data, error } = await supabase
    .from("performance_goals")
    .select(`
      *,
      user:user_id(id, full_name, avatar_url),
      creator:created_by(id, full_name)
    `)
    .eq("user_id", targetUserId)
    .order("target_date", { ascending: true });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function createPerformanceGoal(input: {
  user_id: string;
  review_id?: string;
  title: string;
  description?: string;
  target_date?: string;
  priority?: string;
}) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "performance:create");

  const { data, error } = await supabase
    .from("performance_goals")
    .insert({
      ...input,
      created_by: session.user.id,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updatePerformanceGoal(id: string, updates: Record<string, any>) {
  const supabase = createAdminClient();
  const session = await requireSession();

  const { data, error } = await supabase
    .from("performance_goals")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

// ──────────────────────────────
// PERFORMANCE STATS
// ──────────────────────────────

export async function getPerformanceStats() {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "performance:view");

  const [
    totalReviewsRes,
    pendingReviewsRes,
    averageRatingRes,
    activeGoalsRes,
    completedGoalsRes,
  ] = await Promise.all([
    supabase.from("performance_reviews").select("*", { count: "exact", head: true }),
    supabase.from("performance_reviews").select("*", { count: "exact", head: true }).in("status", ["draft", "submitted"]),
    supabase.from("performance_reviews").select("overall_rating").not("overall_rating", "is", null),
    supabase.from("performance_goals").select("*", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("performance_goals").select("*", { count: "exact", head: true }).eq("status", "completed"),
  ]);

  const ratings = averageRatingRes.data || [];
  const avgRating = ratings.length > 0
    ? Math.round((ratings.reduce((sum: number, r: any) => sum + Number(r.overall_rating), 0) / ratings.length) * 10) / 10
    : 0;

  return {
    totalReviews: totalReviewsRes.count ?? 0,
    pendingReviews: pendingReviewsRes.count ?? 0,
    averageRating: avgRating,
    activeGoals: activeGoalsRes.count ?? 0,
    completedGoals: completedGoalsRes.count ?? 0,
  };
}
