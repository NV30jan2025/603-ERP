// ============================================
// 603 ERP API — Main Entry Point
// ============================================
// Hono.js REST API with API-key auth, scope guards,
// and automatic location scoping.
//
// Deployable to:
//   • Node.js (via @hono/node-server + tsx)
//   • Cloudflare Workers (via wrangler)
//
// All routes follow the pattern:
//   authMiddleware → scopeGuard → handler
// ============================================

import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { prettyJSON } from "hono/pretty-json";

// Middleware
import { authMiddleware } from "./middleware/auth.js";

// Route modules
import authRoutes from "./routes/auth.js";
import usersRoutes from "./routes/users.js";
import attendanceRoutes from "./routes/attendance.js";
import tasksRoutes from "./routes/tasks.js";
import clientsRoutes from "./routes/clients.js";
import paymentsRoutes from "./routes/payments.js";
import leavesRoutes from "./routes/leaves.js";
import approvalsRoutes from "./routes/approvals.js";
import analyticsRoutes from "./routes/analytics.js";
import docsRoutes from "./routes/docs.js";
import whatsappRoutes from "./routes/whatsapp.js";
import locationRoutes from "./routes/locations.js";

// ── Load .env in Node.js mode ──
// Cloudflare Workers provide env via the `env` binding, so
// dotenv is only needed for local dev.
try {
  const dotenv = await import("dotenv");
  dotenv.config();
} catch {
  // dotenv not available (CF Workers) — env vars come from wrangler.toml
}

const app = new Hono();

// ════════════════════════════════════════════
// Global middleware
// ════════════════════════════════════════════
app.use("*", cors());
app.use("*", logger());
app.use("*", prettyJSON());

// ════════════════════════════════════════════
// Public endpoints (no auth required)
// ════════════════════════════════════════════

/** Health check — used by uptime monitors and load balancers */
app.get("/health", async (c) => {
  // Check WhatsApp API connectivity
  let whatsappConnected = false;
  try {
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    if (phoneId && token) {
      const res = await fetch(
        `https://graph.facebook.com/v19.0/${phoneId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      whatsappConnected = res.ok;
    }
  } catch {
    whatsappConnected = false;
  }

  return c.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    whatsapp_connected: whatsappConnected,
  });
});

/** API root — useful for discovery */
app.get("/", (c) =>
  c.json({
    name: "603 ERP API",
    version: "1.0.0",
    docs: "/docs/api",
    health: "/health",
  })
);

/** Interactive API Documentation Page */
app.route("/docs/api", docsRoutes);

// ════════════════════════════════════════════
// WhatsApp webhook routes (PUBLIC — no auth)
// ════════════════════════════════════════════
// Meta calls these endpoints directly, so they
// must not require API key authentication.
// Note: Only webhook GET/POST are public; admin
// endpoints (logs, send-test, opt-in) are under v1.
const whatsappPublic = new Hono();
whatsappPublic.get("/webhook", async (c) => {
  const { handleWebhookVerification } = await import("./whatsapp/webhook.js");
  return handleWebhookVerification(c);
});
whatsappPublic.post("/webhook", async (c) => {
  const { handleInboundMessage } = await import("./whatsapp/webhook.js");
  return handleInboundMessage(c);
});
app.route("/api/v1/whatsapp", whatsappPublic);

// ════════════════════════════════════════════
// Authenticated API v1 routes
// ════════════════════════════════════════════
// All routes under /api/v1 require a valid API key.
// The authMiddleware runs first, then each route module
// uses scopeGuard() to enforce granular permissions.

const v1 = new Hono();
v1.use("*", authMiddleware);

v1.route("/auth", authRoutes);
v1.route("/users", usersRoutes);
v1.route("/attendance", attendanceRoutes);
v1.route("/tasks", tasksRoutes);
v1.route("/clients", clientsRoutes);
v1.route("/payments", paymentsRoutes);
v1.route("/leaves", leavesRoutes);
v1.route("/approvals", approvalsRoutes);
v1.route("/analytics", analyticsRoutes);
v1.route("/locations", locationRoutes);
v1.route("/whatsapp", whatsappRoutes); // Authenticated WhatsApp admin routes (logs, send-test, opt-in)

app.route("/api/v1", v1);

// ════════════════════════════════════════════
// 404 fallback
// ════════════════════════════════════════════
app.notFound((c) =>
  c.json(
    {
      success: false,
      data: null,
      error: `Route not found: ${c.req.method} ${c.req.path}`,
    },
    404
  )
);

// ════════════════════════════════════════════
// Global error handler
// ════════════════════════════════════════════
app.onError((err, c) => {
  console.error("[API Error]", err);
  return c.json(
    {
      success: false,
      data: null,
      error: err.message || "Internal server error",
    },
    500
  );
});

// ════════════════════════════════════════════
// Start server (Node.js mode)
// ════════════════════════════════════════════
// When running under Cloudflare Workers, the default
// export is used instead.
const port = parseInt(process.env.PORT || "8787", 10);

// Dynamic import to avoid bundling in CF Workers
try {
  const { serve } = await import("@hono/node-server");
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(`\n🚀 603 ERP API running on http://localhost:${info.port}`);
    console.log(`   Health: http://localhost:${info.port}/health`);
    console.log(`   API:    http://localhost:${info.port}/api/v1\n`);
  });
} catch {
  // Not in Node.js — export for CF Workers
}

// Cloudflare Workers export
export default app;
