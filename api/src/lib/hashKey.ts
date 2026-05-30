// ============================================
// SHA-256 Key Hashing Utility
// ============================================
// API keys are stored as SHA-256 hashes in the database.
// The raw key (erp_live_xxxx) is NEVER persisted.
// When a request comes in, we hash the provided key
// and compare against stored hashes.
//
// Uses the Web Crypto API so it works in both
// Node.js 18+ and Cloudflare Workers.
// ============================================

/**
 * Hash a raw API key string to SHA-256 hex.
 * Compatible with Node.js (globalThis.crypto) and CF Workers.
 */
export async function hashKey(rawKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(rawKey);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}
