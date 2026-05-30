// ============================================
// 603 ERP API — Shared TypeScript Types
// ============================================

/** Valid API scopes that can be assigned to an API key */
export type ApiScope =
  | "read:users"
  | "read:attendance"
  | "read:tasks"
  | "read:clients"
  | "read:leaves"
  | "read:approvals"
  | "read:analytics"
  | "read:payments"
  | "read:locations"
  | "read:occupancy"
  | "read:whatsapp_logs"
  | "write:whatsapp"
  | "write:users";

/** Row from the api_keys table after lookup */
export interface ApiKeyRecord {
  id: string;
  key_hash: string;
  label: string;
  scopes: ApiScope[];
  location_id: string | null;
  created_by: string;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

/** Contextual data attached to every authenticated request */
export interface ApiContext {
  keyId: string;
  label: string;
  scopes: ApiScope[];
  locationId: string | null;
}

declare module "hono" {
  interface ContextVariableMap {
    apiCtx: ApiContext;
  }
}

/** Standard paginated API response envelope */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T | null;
  meta?: {
    total: number;
    page: number;
    per_page: number;
    location_id: string | null;
  };
  error: string | null;
}

/** Pagination params extracted from query string */
export interface PaginationParams {
  page: number;
  perPage: number;
  offset: number;
}

// ---- Database row types (matching Supabase schema) ----

export interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: string;
  location_id: string | null;
  is_active: boolean;
  whatsapp_number?: string | null;
  whatsapp_opted_in?: boolean;
}

export interface AttendanceLogRow {
  id: string;
  user_id: string;
  location_id: string | null;
  check_in: string | null;
  check_out: string | null;
  status: string;
}

export interface TaskRow {
  id: string;
  title: string;
  assigned_to: string | null;
  location_id: string | null;
  status: string;
  priority: string;
}

export interface ClientRow {
  id: string;
  name: string;
  location_id: string | null;
  email: string | null;
}

export interface InvoiceRow {
  id: string;
  client_id: string;
  amount: number;
  status: string;
}

export interface PaymentRow {
  id: string;
  invoice_id: string;
  receipt_url: string | null;
  verified_by: string | null;
}

export interface LeaveRow {
  id: string;
  user_id: string;
  type: string;
  status: string;
  from_date: string;
  to_date: string;
}

export interface ApprovalRow {
  id: string;
  workflow_type: string;
  requester_id: string;
  status: string;
  current_step: number;
  total_steps: number;
}

// ---- New row types for WhatsApp & Occupancy ----

export interface WhatsAppLogRow {
  id: string;
  user_id: string | null;
  direction: "inbound" | "outbound";
  message_type: string;
  template_name: string | null;
  content: string;
  wa_message_id: string | null;
  status: string;
  created_at: string;
}

export interface WhatsAppSessionRow {
  id: string;
  whatsapp_number: string;
  user_id: string;
  current_flow: string | null;
  flow_step: number;
  flow_data: Record<string, unknown>;
  last_active: string;
}

export interface OccupancyLogRow {
  id: string;
  location_id: string;
  timestamp: string;
  total_capacity: number;
  checked_in_count: number;
  occupancy_percent: number;
  peak_hour: boolean;
}

export interface LocationRow {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  total_capacity: number;
  is_active: boolean;
}

export interface DailyReportRow {
  id: string;
  user_id: string;
  work_done: string;
  blockers: string;
  productivity_rating: number;
  report_date: string;
  created_at: string;
}
