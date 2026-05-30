// ============================================
// Pagination Helper
// ============================================
// Extracts page & per_page from query params
// and computes the Supabase .range() offset.
// ============================================

import type { PaginationParams } from "../types/index.js";

/**
 * Extract pagination parameters from query string.
 * Defaults: page=1, per_page=20 (max 100).
 */
export function parsePagination(query: Record<string, string>): PaginationParams {
  const page = Math.max(1, parseInt(query.page || "1", 10) || 1);
  const perPage = Math.min(100, Math.max(1, parseInt(query.per_page || "20", 10) || 20));
  const offset = (page - 1) * perPage;
  return { page, perPage, offset };
}
