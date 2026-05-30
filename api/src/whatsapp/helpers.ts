// ============================================
// WhatsApp Helpers
// Shared utility functions for WhatsApp integration
// ============================================

import { getSupabase } from "../lib/supabase.js";

// ============================================
// Phone Number Utilities
// ============================================

/**
 * Format a phone number by stripping non-numeric characters.
 * Removes +, spaces, dashes, and parentheses.
 * @param phone - Raw phone number string (e.g. "+91 98765 43210")
 * @returns Cleaned numeric string (e.g. "919876543210")
 */
export function formatPhone(phone: string): string {
  return phone.replace(/[\s+\-()]/g, "");
}

// ============================================
// User Lookup
// ============================================

/**
 * Fetch a user and check if they are eligible for WhatsApp notifications.
 * A user is eligible if they have opted in and have a WhatsApp number on file.
 * @param userId - The user's UUID
 * @returns User details with formatted phone, or null if not eligible
 */
export async function getUserForNotification(userId: string): Promise<{
  id: string;
  full_name: string;
  whatsapp_number: string;
  phone: string;
} | null> {
  const supabase = getSupabase();

  const { data: user } = await supabase
    .from("users")
    .select("id, full_name, whatsapp_number, whatsapp_opted_in")
    .eq("id", userId)
    .single();

  if (!user || !user.whatsapp_opted_in || !user.whatsapp_number) {
    return null;
  }

  return {
    id: user.id,
    full_name: user.full_name,
    whatsapp_number: user.whatsapp_number,
    phone: formatPhone(user.whatsapp_number),
  };
}

// ============================================
// Session Management
// ============================================

/**
 * Clean up stale WhatsApp sessions that have been inactive for over 30 minutes.
 * This prevents abandoned conversation sessions from lingering in the database.
 * @returns The number of sessions deleted
 */
export async function cleanupStaleSessions(): Promise<number> {
  const supabase = getSupabase();
  const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();

  const { data } = await supabase
    .from("whatsapp_sessions")
    .delete()
    .lt("last_active", thirtyMinAgo)
    .select("id");

  return data?.length || 0;
}
