// ============================================
// Communications Actions — Announcements & Discussions
// ============================================
import { createAdminClient } from "@/lib/supabase/admin";
import { requireSession, requirePermission, getScopedLocationId } from "@/lib/auth/authorization";

// ──────────────────────────────
// ANNOUNCEMENTS
// ──────────────────────────────

export async function getAnnouncements(options?: { limit?: number; includeExpired?: boolean }) {
  const supabase = createAdminClient();
  const session = await requireSession();

  let query = supabase
    .from("announcements")
    .select(`
      *,
      author:author_id(id, full_name, avatar_url, role)
    `)
    .eq("is_active", true)
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false });

  if (!options?.includeExpired) {
    query = query.or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  // Filter by role targeting
  const userRole = session.user.role;
  return (data || []).filter((a: any) => {
    if (!a.target_roles || a.target_roles.length === 0) return true;
    return a.target_roles.includes(userRole);
  });
}

export async function createAnnouncement(input: {
  title: string;
  content: string;
  priority?: string;
  category?: string;
  target_roles?: string[];
  target_locations?: string[];
  is_pinned?: boolean;
  expires_at?: string;
}) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "communications:create");

  const { data, error } = await supabase
    .from("announcements")
    .insert({
      ...input,
      author_id: session.user.id,
      published_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateAnnouncement(id: string, updates: Record<string, any>) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "communications:update");

  const { data, error } = await supabase
    .from("announcements")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteAnnouncement(id: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "communications:delete");

  const { error } = await supabase
    .from("announcements")
    .update({ is_active: false })
    .eq("id", id);

  if (error) throw new Error(error.message);
  return { success: true };
}

export async function markAnnouncementRead(id: string) {
  const supabase = createAdminClient();
  const session = await requireSession();

  // Fetch current read_by, then append user ID
  const { data } = await supabase
    .from("announcements")
    .select("read_by")
    .eq("id", id)
    .single();

  const readBy: string[] = data?.read_by || [];
  if (!readBy.includes(session.user.id)) {
    readBy.push(session.user.id);
    await supabase
      .from("announcements")
      .update({ read_by: readBy })
      .eq("id", id);
  }

  return { success: true };
}

// ──────────────────────────────
// DISCUSSIONS
// ──────────────────────────────

export async function getDiscussionThreads(options?: { category?: string; limit?: number }) {
  const supabase = createAdminClient();
  await requireSession();

  let query = supabase
    .from("discussion_threads")
    .select(`
      *,
      author:author_id(id, full_name, avatar_url, role)
    `)
    .order("is_pinned", { ascending: false })
    .order("last_reply_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (options?.category) {
    query = query.eq("category", options.category);
  }

  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function createDiscussionThread(input: {
  title: string;
  content: string;
  category?: string;
  location_id?: string;
}) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "communications:create");

  const { data, error } = await supabase
    .from("discussion_threads")
    .insert({
      ...input,
      author_id: session.user.id,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function getDiscussionReplies(threadId: string) {
  const supabase = createAdminClient();
  await requireSession();

  const { data, error } = await supabase
    .from("discussion_replies")
    .select(`
      *,
      author:author_id(id, full_name, avatar_url, role)
    `)
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function createDiscussionReply(threadId: string, content: string, parentReplyId?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "communications:create");

  const { data, error } = await supabase
    .from("discussion_replies")
    .insert({
      thread_id: threadId,
      author_id: session.user.id,
      content,
      parent_reply_id: parentReplyId || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}
