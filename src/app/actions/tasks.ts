"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  canAccessLocation,
  canAssignTasks,
  getScopedLocationId,
  requirePermission,
  requireSession,
} from "@/lib/auth/authorization";
import type { DbTask, TaskPriority, TaskStatus, UserRole } from "@/types";
import { createNotification } from "@/app/actions/notifications";

interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  locationId?: string;
  assigneeId?: string;
  search?: string;
}

interface TaskInput {
  title: string;
  description?: string;
  assigned_to?: string;
  assignee_ids?: string[];
  assignment_role?: UserRole;
  assignment_location_id?: string;
  location_id?: string;
  priority: TaskPriority;
  status?: TaskStatus;
  rejected_reason?: string;
  due_date?: string;
  progress_percent?: number;
}

async function getUserAssignedTaskIds(userId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("task_assignments")
    .select("task_id")
    .eq("user_id", userId);

  if (error) {
    console.error("Error fetching task assignments:", error);
    return [];
  }

  return (data ?? []).map((entry) => entry.task_id).filter(Boolean);
}

async function getAllowedTaskIdsForRole(role: UserRole, userId: string, locationId?: string | null) {
  if (role === "main_admin" || role === "director" || role === "hr") {
    return null;
  }

  const assignedIds = await getUserAssignedTaskIds(userId);
  if (role === "employee") {
    return assignedIds;
  }

  if (role === "community_manager" || role === "manager") {
    return assignedIds;
  }

  return [];
}

function toFilterableTaskStatus(input: string): TaskStatus {
  if (["pending", "awaiting_approval", "in_progress", "completed", "reviewed", "rejected", "cancelled"].includes(input)) {
    return input as TaskStatus;
  }
  return "pending";
}

export async function getTasks(filters?: TaskFilters) {
  const supabase = createAdminClient();
  const session = await requireSession();
  const { role, id: userId, locationId } = session.user;

  requirePermission(role, "tasks:read");

  let query = supabase
    .from("tasks")
    .select(`
      *,
      assigned_to_user:users!tasks_assigned_to_fkey (id, full_name, email),
      assigned_by_user:users!tasks_assigned_by_fkey (id, full_name, email),
      location:locations (id, name)
    `)
    .order("created_at", { ascending: false });

  const scopedLocation = getScopedLocationId(session.user);
  if (scopedLocation) {
    query = query.eq("location_id", scopedLocation);
  } else if (filters?.locationId) {
    query = query.eq("location_id", filters.locationId);
  }

  if (filters?.status) {
    query = query.eq("status", filters.status);
  }

  if (filters?.priority) {
    query = query.eq("priority", filters.priority);
  }

  if (filters?.assigneeId) {
    query = query.eq("assigned_to", filters.assigneeId);
  }

  if (filters?.search?.trim()) {
    query = query.ilike("title", `%${filters.search.trim()}%`);
  }

  const allowedIds = await getAllowedTaskIdsForRole(role, userId, locationId);
  if (allowedIds && allowedIds.length > 0) {
    query = query.or(`id.in.(${allowedIds.join(',')}),assigned_by.eq.${userId}`);
  } else if (role === "employee" || role === "community_manager") {
    query = query.or(`assigned_to.eq.${userId},assigned_by.eq.${userId}`);
  }

  const { data, error } = await query;
  if (error) {
    console.error("Error fetching tasks:", error);
    return [];
  }

  return data ?? [];
}

async function resolveAssigneeIds(input: TaskInput) {
  const assignees = new Set<string>();

  if (input.assigned_to) {
    assignees.add(input.assigned_to);
  }

  if (input.assignee_ids?.length) {
    input.assignee_ids.forEach((id) => assignees.add(id));
  }

  const supabase = createAdminClient();

  if (input.assignment_role) {
    let roleQuery = supabase.from("users").select("id").eq("role", input.assignment_role).eq("is_active", true);
    if (input.assignment_location_id) {
      roleQuery = roleQuery.eq("location_id", input.assignment_location_id);
    }
    const { data } = await roleQuery;
    (data ?? []).forEach((user) => assignees.add(user.id));
  }

  if (input.assignment_location_id) {
    const { data } = await supabase
      .from("users")
      .select("id")
      .eq("location_id", input.assignment_location_id)
      .eq("is_active", true);
    (data ?? []).forEach((user) => assignees.add(user.id));
  }

  return Array.from(assignees);
}

export async function createTask(formData: TaskInput) {
  const supabase = createAdminClient();
  const session = await requireSession();

  requirePermission(session.user.role, "tasks:create");
  
  // Admins/Directors/Managers/HR can assign to others. 
  // Employees can only "assign" to themselves (effectively requesting a task).
  const canAssignToOthers = canAssignTasks(session.user.role);
  
  if (!canAssignToOthers && formData.assigned_to && formData.assigned_to !== session.user.id) {
    throw new Error("You are only allowed to create tasks for yourself");
  }

  if (!canAccessLocation(session.user, formData.location_id ?? formData.assignment_location_id)) {
    throw new Error("Location access denied");
  }

  const assigneeIds = await resolveAssigneeIds(formData);
  const primaryAssignee = assigneeIds[0] ?? formData.assigned_to ?? null;

  const payload = {
    title: formData.title,
    description: formData.description ?? null,
    assigned_to: primaryAssignee || null,
    assigned_by: session.user.id,
    location_id: (formData.location_id ?? formData.assignment_location_id ?? session.user.locationId) || null,
    priority: formData.priority,
    status: formData.status ?? "pending",

    due_date: formData.due_date || null,
    progress_percent: formData.progress_percent ?? 0,
    assignment_mode: formData.assignment_location_id
      ? "location"
      : assigneeIds.length > 1
      ? "multi"
      : "single",
  };

  // Defensive check: If columns don't exist, remove them from payload to prevent crash
  // In a real environment, we should run the migration, but this keeps the system running.
  let data: any;
  let error: any;

  try {
    const result = await supabase.from("tasks").insert(payload).select("*").single();
    data = result.data;
    error = result.error;
  } catch (err: any) {
    if (err.message?.includes("assignment_mode") || err.message?.includes("progress_percent")) {
      console.warn("Falling back to legacy task schema (missing columns)");
      const { assignment_mode, progress_percent, ...legacyPayload } = payload;
      const result = await supabase.from("tasks").insert(legacyPayload).select("*").single();
      data = result.data;
      error = result.error;
    } else {
      throw err;
    }
  }

  if (error) {
    // Second chance for error handling if it wasn't caught by the try-catch (Supabase error vs Postgres error)
    if (error.message?.includes("assignment_mode") || error.message?.includes("progress_percent")) {
       console.warn("Falling back to legacy task schema (missing columns) via error catch");
       const { assignment_mode, progress_percent, ...legacyPayload } = payload as any;
       const result = await supabase.from("tasks").insert(legacyPayload).select("*").single();
       data = result.data;
       error = result.error;
    }
  }

  if (error) {

    console.error("Error creating task:", error);
    throw new Error(error.message);
  }

  const assignmentRows: Array<{
    task_id: string;
    user_id: string | null;
    role: string | null;
    location_id: string | null;
    assigned_by: string;
    assignment_type: string;
  }> = assigneeIds.map((userId) => ({
    task_id: data.id,
    user_id: userId,
    role: null,
    location_id: formData.assignment_location_id ?? null,
    assigned_by: session.user.id,
    assignment_type: "user",
  }));

  if (formData.assignment_role) {
    assignmentRows.push({
      task_id: data.id,
      user_id: null,
      role: formData.assignment_role,
      location_id: formData.assignment_location_id ?? null,
      assigned_by: session.user.id,
      assignment_type: "role",
    });
  }

  if (formData.assignment_location_id) {
    assignmentRows.push({
      task_id: data.id,
      user_id: null,
      role: null,
      location_id: formData.assignment_location_id,
      assigned_by: session.user.id,
      assignment_type: "location",
    });
  }

  if (assignmentRows.length > 0) {
    const { error: assignmentError } = await supabase.from("task_assignments").insert(assignmentRows);
    if (assignmentError) {
      console.error("Error creating task assignments:", assignmentError);
      throw new Error(assignmentError.message);
    }
  }

  await supabase.from("task_activity_logs").insert({
    task_id: data.id,
    user_id: session.user.id,
    action: "task_created",
    details: {
      title: data.title,
      priority: data.priority,
      assignment_mode: data.assignment_mode,
      assignee_count: assigneeIds.length,
    },
  });

  for (const userId of assigneeIds) {
    await createNotification({
      userId,
      title: "New task assigned",
      message: `${data.title} has been assigned to you`,
      type: "task_assigned",
      actionUrl: "/dashboard/tasks",
      entityType: "task",
      entityId: data.id,
    });
  }

  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "create",
    entity_type: "task",
    entity_id: data.id,
    new_values: data,
  });

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return data as DbTask;
}

export async function updateTask(id: string, formData: Partial<TaskInput>) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "tasks:update");

  const { data: existing, error: existingError } = await supabase
    .from("tasks")
    .select("*")
    .eq("id", id)
    .single();

  if (existingError || !existing) {
    throw new Error("Task not found");
  }

  const canFullUpdate =
    canAssignTasks(session.user.role) ||
    existing.assigned_by === session.user.id ||
    session.user.role === "main_admin" ||
    session.user.role === "director";

  const basePayload: Record<string, unknown> = {
    status: formData.status ?? existing.status,
    progress_percent:
      typeof formData.progress_percent === "number" ? formData.progress_percent : existing.progress_percent,
    description: formData.description ?? existing.description,
    due_date: formData.due_date ?? existing.due_date,
  };

  if (canFullUpdate) {
    if (typeof formData.title === "string") basePayload.title = formData.title;
    if (formData.priority) basePayload.priority = formData.priority;
    if (formData.assigned_to) basePayload.assigned_to = formData.assigned_to;
    if (formData.location_id) {
      if (!canAccessLocation(session.user, formData.location_id)) {
        throw new Error("Location access denied");
      }
      basePayload.location_id = formData.location_id;
    }
  }

  if (basePayload.status === "completed") {
    basePayload.completed_at = new Date().toISOString();
    basePayload.progress_percent = 100;
  } else if (basePayload.status === "reviewed") {
    basePayload.reviewed_at = new Date().toISOString();
    basePayload.reviewed_by = session.user.id;
  } else if (basePayload.status === "rejected") {
    basePayload.rejected_reason = formData.rejected_reason || existing.rejected_reason || "Rejected during review";
  } else if (existing.completed_at) {
    basePayload.completed_at = null;
  }

  const { data, error } = await supabase.from("tasks").update(basePayload).eq("id", id).select("*").single();
  if (error) {
    console.error("Error updating task:", error);
    throw new Error(error.message);
  }

  await supabase.from("task_activity_logs").insert({
    task_id: id,
    user_id: session.user.id,
    action: "task_updated",
    details: {
      before: {
        status: existing.status,
        progress_percent: existing.progress_percent,
      },
      after: {
        status: data.status,
        progress_percent: data.progress_percent,
      },
    },
  });

  if (existing.assigned_by && existing.assigned_by !== session.user.id) {
    await createNotification({
      userId: existing.assigned_by,
      title: "Task status updated",
      message: `${data.title} moved to ${String(data.status).replace("_", " ")}`,
      type: data.status === "rejected" ? "rejection_notice" : "approval_notice",
      actionUrl: "/dashboard/tasks",
      entityType: "task",
      entityId: id,
    });
  }

  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "update",
    entity_type: "task",
    entity_id: id,
    old_values: existing,
    new_values: data,
  });

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  // ── INTERCONNECTION: Task Completion → Manager/HR Review Notification ──
  if (data.status === "completed" && existing.status !== "completed") {
    const assigneeId = data.assigned_to ?? session.user.id;
    
    // 1. Notify the assignee (already exists)
    if (assigneeId) {
      try {
        await createNotification({
          userId: assigneeId,
          title: "Task completed – include in your report",
          message: `"${data.title}" is done. Submit your report to log this achievement.`,
          type: "report_reminder",
          actionUrl: "/dashboard/reports",
          entityType: "task",
          entityId: id,
        });
      } catch (e) {
        console.warn("Failed to send task→report reminder:", e);
      }
    }

    // 2. Notify HR and Managers to "Approve" (Review) the completed work
    try {
      const { data: reviewers } = await supabase
        .from("users")
        .select("id")
        .in("role", ["manager", "hr", "main_admin", "director"])
        .eq("location_id", data.location_id)
        .eq("is_active", true);

      if (reviewers && reviewers.length > 0) {
        for (const reviewer of reviewers) {
          // Don't notify the person who just completed it if they are a manager
          if (reviewer.id === session.user.id) continue;

          await createNotification({
            userId: reviewer.id,
            title: "Task Review Required",
            message: `${session.user.name} completed: "${data.title}". Please verify and mark as reviewed.`,
            type: "approval_notice",
            actionUrl: "/dashboard/tasks",
            entityType: "task",
            entityId: id,
          });
        }
      }
    } catch (e) {
      console.warn("Failed to notify reviewers of completed task:", e);
    }
  }

  return data as DbTask;
}

export async function deleteTask(id: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "tasks:delete");

  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) {
    console.error("Error deleting task:", error);
    throw new Error(error.message);
  }

  await supabase.from("audit_logs").insert({
    user_id: session.user.id,
    action: "delete",
    entity_type: "task",
    entity_id: id,
  });

  revalidatePath("/dashboard/tasks");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function approveTask(id: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  const { role } = session.user;

  requirePermission(role, "tasks:approve");

  // Fetch task to check who assigned it and their role
  const { data: task, error: fetchError } = await supabase
    .from("tasks")
    .select("*, assigned_by_user:users!tasks_assigned_by_fkey(role)")
    .eq("id", id)
    .single();

  if (fetchError || !task) throw new Error("Task not found");

  const requesterRole = (task.assigned_by_user as any)?.role as UserRole;
  
  // Custom logic: Directors/Admins don't need approval, but if they are approving someone else's task:
  // Managers can approve for anyone below them (HR, CM, Employee)
  // HR can approve for Employees
  const canApprove = (role === "main_admin" || role === "director") || 
                     (role === "manager" && ["hr", "community_manager", "employee"].includes(requesterRole)) ||
                     (role === "hr" && requesterRole === "employee");

  if (!canApprove) {
    throw new Error("You do not have permission to approve this task based on hierarchy");
  }

  return updateTask(id, { status: "pending" });
}

export async function rejectTask(id: string, reason: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  const { role } = session.user;

  requirePermission(role, "tasks:approve");

  // Fetch task to check who assigned it and their role
  const { data: task, error: fetchError } = await supabase
    .from("tasks")
    .select("*, assigned_by_user:users!tasks_assigned_by_fkey(role)")
    .eq("id", id)
    .single();

  if (fetchError || !task) throw new Error("Task not found");

  const requesterRole = (task.assigned_by_user as any)?.role as UserRole;
  
  const canReject = (role === "main_admin" || role === "director") || 
                    (role === "manager" && ["hr", "community_manager", "employee"].includes(requesterRole)) ||
                    (role === "hr" && requesterRole === "employee");

  if (!canReject) {
    throw new Error("You do not have permission to reject this task based on hierarchy");
  }

  return updateTask(id, { status: "rejected", rejected_reason: reason } as any);
}

export async function updateTaskStatus(id: string, status: TaskStatus) {
  return updateTask(id, { status });
}

export async function addTaskComment(taskId: string, comment: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "tasks:update");

  const { data, error } = await supabase
    .from("task_comments")
    .insert({
      task_id: taskId,
      user_id: session.user.id,
      comment,
    })
    .select("*")
    .single();

  if (error) {
    console.error("Error adding task comment:", error);
    throw new Error(error.message);
  }

  await supabase.from("task_activity_logs").insert({
    task_id: taskId,
    user_id: session.user.id,
    action: "comment_added",
    details: { comment_preview: comment.slice(0, 120) },
  });

  revalidatePath("/dashboard/tasks");
  return data;
}

export async function addTaskAttachment(
  taskId: string,
  attachment: {
    path: string;
    fileName: string;
    mimeType?: string;
    fileSize?: number;
    signedUrl: string;
  }
) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "tasks:update");

  const { data, error } = await supabase
    .from("task_attachments")
    .insert({
      task_id: taskId,
      file_path: attachment.path,
      file_url: attachment.signedUrl,
      file_name: attachment.fileName,
      mime_type: attachment.mimeType ?? null,
      file_size: attachment.fileSize ?? null,
      uploaded_by: session.user.id,
    })
    .select("*")
    .single();

  if (error) {
    console.error("Error adding task attachment:", error);
    throw new Error(error.message);
  }

  await supabase.from("task_activity_logs").insert({
    task_id: taskId,
    user_id: session.user.id,
    action: "attachment_added",
    details: { file_name: attachment.fileName },
  });

  revalidatePath("/dashboard/tasks");
  return data;
}

export async function getTaskDetail(taskId: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "tasks:read");

  const { data: task, error } = await supabase
    .from("tasks")
    .select(`
      *,
      assigned_to_user:users!tasks_assigned_to_fkey (id, full_name, email),
      assigned_by_user:users!tasks_assigned_by_fkey (id, full_name, email),
      location:locations (id, name)
    `)
    .eq("id", taskId)
    .single();

  if (error || !task) {
    console.error("Error fetching task detail:", error);
    throw new Error("Task not found");
  }

  const scopedLocation = getScopedLocationId(session.user);
  if (scopedLocation && task.location_id && task.location_id !== scopedLocation) {
    throw new Error("Forbidden");
  }

  const [{ data: assignments }, { data: comments }, { data: attachments }, { data: activity }] =
    await Promise.all([
      supabase.from("task_assignments").select("*").eq("task_id", taskId).order("created_at", { ascending: true }),
      supabase
        .from("task_comments")
        .select("*, users (id, full_name)")
        .eq("task_id", taskId)
        .order("created_at", { ascending: false }),
      supabase.from("task_attachments").select("*").eq("task_id", taskId).order("created_at", { ascending: false }),
      supabase.from("task_activity_logs").select("*, users (id, full_name)").eq("task_id", taskId).order("created_at", { ascending: false }),
    ]);

  return {
    task,
    assignments: assignments ?? [],
    comments: comments ?? [],
    attachments: attachments ?? [],
    activity: activity ?? [],
  };
}

export async function getTodayCompletedTasks() {
  const supabase = createAdminClient();
  const session = await requireSession();
  const userId = session.user.id;

  // Get tasks that are 'completed' or 'reviewed' and updated today
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, description, status, progress_percent")
    .eq("assigned_to", userId)
    .in("status", ["completed", "reviewed"])
    .gte("updated_at", todayStart.toISOString())
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Error fetching today's completed tasks:", error);
    return [];
  }

  return data || [];
}
