// ============================================
// Scope Guard Middleware Factory
// ============================================
// Usage:  app.get("/users", scopeGuard("read:users"), handler)
//
// Checks that the API key's scopes[] array includes the
// required scope. Returns 403 if the scope is missing.
// Must be used AFTER authMiddleware so `apiCtx` exists.
// ============================================

import { Context, Next } from "hono";
import type { ApiScope, ApiContext } from "../types/index.js";

/**
 * Returns a Hono middleware that enforces a specific scope.
 * @param requiredScope - The scope string the key must have
 */
export function scopeGuard(requiredScope: ApiScope) {
  return async (c: Context, next: Next) => {
    const apiCtx = c.get("apiCtx") as ApiContext | undefined;

    if (!apiCtx) {
      return c.json(
        { success: false, data: null, error: "Authentication required" },
        401
      );
    }

    if (!apiCtx.scopes.includes(requiredScope)) {
      return c.json(
        {
          success: false,
          data: null,
          error: `Insufficient scope. Required: ${requiredScope}`,
        },
        403
      );
    }

    await next();
  };
}
