// ============================================
// Escalation Actions — Rule Engine & Incident Management
// ============================================
import { createAdminClient } from "@/lib/supabase/admin";
import { requireSession, requirePermission } from "@/lib/auth/authorization";

export async function getEscalationRules() {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "escalations:view");

  const { data, error } = await supabase
    .from("escalation_rules")
    .select(`
      *,
      creator:created_by(id, full_name, role)
    `)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function createEscalationRule(input: {
  name: string;
  description?: string;
  trigger_type: string;
  threshold_value: number;
  threshold_unit: string;
  escalate_to_role: string;
  notify_roles?: string[];
  auto_escalate?: boolean;
}) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "escalations:create");

  const { data, error } = await supabase
    .from("escalation_rules")
    .insert({
      ...input,
      created_by: session.user.id,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateEscalationRule(id: string, updates: Record<string, any>) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "escalations:update");

  const { data, error } = await supabase
    .from("escalation_rules")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function getEscalationIncidents(status?: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "escalations:view");

  let query = supabase
    .from("escalation_incidents")
    .select(`
      *,
      rule:rule_id(id, name, trigger_type),
      affected_user:affected_user_id(id, full_name, role),
      escalated_to:escalated_to_user_id(id, full_name, role),
      resolver:resolved_by(id, full_name)
    `)
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function createEscalationIncident(input: {
  rule_id: string;
  trigger_type: string;
  entity_type: string;
  entity_id: string;
  affected_user_id?: string;
  escalated_to_role: string;
  severity?: string;
  title: string;
  description?: string;
}) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "escalations:create");

  const { data, error } = await supabase
    .from("escalation_incidents")
    .insert(input)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function resolveEscalation(id: string, notes: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "escalations:resolve");

  const { data, error } = await supabase
    .from("escalation_incidents")
    .update({
      status: "resolved",
      resolution_notes: notes,
      resolved_by: session.user.id,
      resolved_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateIncidentStatus(id: string, status: string) {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "escalations:update");

  const { data, error } = await supabase
    .from("escalation_incidents")
    .update({ status })
    .eq("id", id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function getEscalationStats() {
  const supabase = createAdminClient();
  const session = await requireSession();
  requirePermission(session.user.role, "escalations:view");

  const [openRes, acknowledgedRes, resolvedRes, criticalRes] = await Promise.all([
    supabase.from("escalation_incidents").select("*", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("escalation_incidents").select("*", { count: "exact", head: true }).eq("status", "acknowledged"),
    supabase.from("escalation_incidents").select("*", { count: "exact", head: true }).eq("status", "resolved"),
    supabase.from("escalation_incidents").select("*", { count: "exact", head: true }).eq("severity", "critical").neq("status", "resolved"),
  ]);

  return {
    open: openRes.count ?? 0,
    acknowledged: acknowledgedRes.count ?? 0,
    resolved: resolvedRes.count ?? 0,
    critical: criticalRes.count ?? 0,
  };
}
