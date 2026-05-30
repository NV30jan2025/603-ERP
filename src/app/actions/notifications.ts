

import { createAdminClient } from "@/lib/supabase/admin";
import { requireSession } from "@/lib/auth/authorization";
import type { DbNotification, NotificationType } from "@/types";

interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type?: NotificationType;
  actionUrl?: string;
  entityType?: "task" | "report" | "attendance" | "location" | "user" | "system";
  entityId?: string;
}

export async function getNotifications(limit = 20): Promise<DbNotification[]> {
  const supabase = createAdminClient();
  const session = await requireSession();

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", session.user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Error fetching notifications:", error);
    return [];
  }

  return (data ?? []) as DbNotification[];
}

export async function getUnreadNotificationCount(): Promise<number> {
  const supabase = createAdminClient();
  const session = await requireSession();

  const { count, error } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", session.user.id)
    .eq("is_read", false);

  if (error) {
    console.error("Error fetching unread notification count:", error);
    return 0;
  }

  return count ?? 0;
}

export async function markNotificationRead(id: string) {
  const supabase = createAdminClient();
  const session = await requireSession();

  const { error } = await supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("user_id", session.user.id);

  if (error) {
    console.error("Error marking notification as read:", error);
    throw new Error(error.message);
  }

  return { success: true };
}

export async function markAllNotificationsRead() {
  const supabase = createAdminClient();
  const session = await requireSession();

  const { error } = await supabase
    .from("notifications")
    .update({
      is_read: true,
      read_at: new Date().toISOString(),
    })
    .eq("user_id", session.user.id)
    .eq("is_read", false);

  if (error) {
    console.error("Error marking all notifications as read:", error);
    throw new Error(error.message);
  }

  return { success: true };
}

export async function createNotification(input: CreateNotificationInput) {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("notifications")
    .insert({
      user_id: input.userId,
      title: input.title,
      message: input.message,
      type: input.type ?? "info",
      action_url: input.actionUrl ?? null,
      entity_type: input.entityType ?? "system",
      entity_id: input.entityId ?? null,
    })
    .select("*")
    .single();

  if (error) {
    console.error("Error creating notification:", error);
    throw new Error(error.message);
  }

  return data as DbNotification;
}

export async function notifyRoles(roles: string[], input: Omit<CreateNotificationInput, "userId">, locationId?: string) {
  const supabase = createAdminClient();
  
  let query = supabase
    .from("users")
    .select("id")
    .in("role", roles)
    .eq("is_active", true)
    .is("deleted_at", null);

  if (locationId) {
    query = query.eq("location_id", locationId);
  }

  const { data: users, error: userError } = await query;
  
  if (userError || !users?.length) return;

  const notifications = users.map(user => ({
    user_id: user.id,
    title: input.title,
    message: input.message,
    type: input.type ?? "info",
    action_url: input.actionUrl ?? null,
    entity_type: input.entityType ?? "system",
    entity_id: input.entityId ?? null,
  }));

  const { error } = await supabase.from("notifications").insert(notifications);
  
  if (error) {
    console.error("Error sending bulk notifications:", error);
  }
}

