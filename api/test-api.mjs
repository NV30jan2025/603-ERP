// ============================================
// 603 ERP API — End-to-End Test Script
// ============================================
// Usage:
//   1. Run the 001_api_keys.sql migration in Supabase
//   2. Generate a key using the SQL function (see README)
//   3. Set the API_KEY env var or edit the fallback below
//   4. Run: node test-api.mjs
// ============================================

const BASE = "http://localhost:8787";
const API_KEY = process.env.API_KEY || "YOUR_API_KEY_HERE";

const headers = { "x-api-key": API_KEY, "Content-Type": "application/json" };

async function test(label, method, path, expectedStatus) {
  try {
    const opts = { method, headers };
    const res = await fetch(`${BASE}${path}`, opts);
    const body = await res.json();
    const pass = res.status === expectedStatus;
    console.log(
      `${pass ? "✅" : "❌"} [${res.status}] ${method} ${path} — ${label}`
    );
    if (!pass) {
      console.log("   Expected:", expectedStatus, "Got:", res.status);
      console.log("   Body:", JSON.stringify(body, null, 2));
    }
    return { pass, status: res.status, body };
  } catch (err) {
    console.log(`❌ [ERR] ${method} ${path} — ${label}: ${err.message}`);
    return { pass: false, status: 0, body: null };
  }
}

async function run() {
  console.log("\n════════════════════════════════════════════");
  console.log("  603 ERP API — Test Suite");
  console.log("════════════════════════════════════════════\n");

  // ── Public endpoints ──
  console.log("── Public Endpoints ──");
  await test("Health check", "GET", "/health", 200);
  await test("Root discovery", "GET", "/", 200);

  // ── Auth rejection ──
  console.log("\n── Auth Rejection ──");
  const noAuth = await fetch(`${BASE}/api/v1/users`);
  console.log(
    `${noAuth.status === 401 ? "✅" : "❌"} [${noAuth.status}] No API key → 401`
  );

  const badAuth = await fetch(`${BASE}/api/v1/users`, {
    headers: { "x-api-key": "erp_live_invalid_key" },
  });
  console.log(
    `${badAuth.status === 401 ? "✅" : "❌"} [${badAuth.status}] Invalid key → 401`
  );

  if (API_KEY === "YOUR_API_KEY_HERE") {
    console.log("\n⚠️  No real API key set — skipping authenticated tests.");
    console.log("   Set API_KEY env var to run full suite.\n");
    return;
  }

  // ── Authenticated endpoints ──
  console.log("\n── Authenticated Endpoints ──");
  await test("Verify API key", "POST", "/api/v1/auth/verify", 200);
  await test("List users", "GET", "/api/v1/users", 200);
  await test("List attendance", "GET", "/api/v1/attendance", 200);
  await test("List tasks", "GET", "/api/v1/tasks", 200);
  await test("List clients", "GET", "/api/v1/clients", 200);
  await test("List leaves", "GET", "/api/v1/leaves", 200);
  await test("List approvals", "GET", "/api/v1/approvals", 200);

  // ── Pagination ──
  console.log("\n── Pagination ──");
  await test("Page 1, 5 per page", "GET", "/api/v1/users?page=1&per_page=5", 200);
  await test("Page 2, 5 per page", "GET", "/api/v1/users?page=2&per_page=5", 200);

  // ── Analytics ──
  console.log("\n── Analytics ──");
  await test("Attendance summary", "GET", "/api/v1/analytics/attendance-summary", 200);
  await test("Task completion", "GET", "/api/v1/analytics/task-completion", 200);
  await test("Leave summary", "GET", "/api/v1/analytics/leave-summary", 200);
  await test("Attendance summary with month", "GET", "/api/v1/analytics/attendance-summary?month=2026-05", 200);

  // ── 404 ──
  console.log("\n── Edge Cases ──");
  await test("Non-existent user", "GET", "/api/v1/users/00000000-0000-0000-0000-000000000000", 404);
  await test("Non-existent task", "GET", "/api/v1/tasks/00000000-0000-0000-0000-000000000000", 404);

  console.log("\n════════════════════════════════════════════");
  console.log("  Test suite complete");
  console.log("════════════════════════════════════════════\n");
}

run();
