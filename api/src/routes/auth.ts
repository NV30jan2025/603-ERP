// ============================================
// Auth Routes — POST /api/v1/auth/verify
// ============================================
// Allows an external project to verify their API key
// and discover what scopes/location they have access to.
// ============================================

import { Hono } from "hono";
import type { ApiContext } from "../types/index.js";

const auth = new Hono();

/**
 * POST /api/v1/auth/verify
 * Verifies the API key (already done by authMiddleware)
 * and returns the scopes + metadata attached to it.
 */
auth.post("/verify", (c) => {
  const apiCtx = c.get("apiCtx") as ApiContext;

  return c.json({
    success: true,
    data: {
      key_id: apiCtx.keyId,
      label: apiCtx.label,
      scopes: apiCtx.scopes,
      location_id: apiCtx.locationId,
    },
    error: null,
  });
});

export default auth;
