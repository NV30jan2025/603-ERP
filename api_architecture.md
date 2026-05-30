# 603 ERP — REST API Architecture

> Full REST API backend built with **Hono.js** + **Supabase** + **TypeScript**, deployable to Cloudflare Workers or Node.js.

---

## File Structure

```
api/
├── package.json                  # Dependencies & scripts
├── tsconfig.json                 # TypeScript config
├── wrangler.toml                 # Cloudflare Workers deploy config
├── .env.example                  # Template environment vars
├── README.md                     # API documentation
│
├── migrations/
│   └── 001_api_keys.sql          # SQL: api_keys table + key generator function
│
└── src/
    ├── index.ts                  # Entry point — Hono app, routing, server start
    │
    ├── types/
    │   └── index.ts              # ApiScope, ApiContext, ApiResponse, DB row types
    │
    ├── lib/
    │   ├── supabase.ts           # Supabase service-role client singleton
    │   ├── hashKey.ts            # SHA-256 hashing via Web Crypto API
    │   └── pagination.ts         # Parse page/per_page query params
    │
    ├── middleware/
    │   ├── auth.ts               # API key validation (hash → lookup → verify)
    │   └── scopeGuard.ts         # Per-route scope permission checker
    │
    └── routes/
        ├── auth.ts               # POST /auth/verify
        ├── users.ts              # GET /users, /users/:id
        ├── attendance.ts         # GET /attendance, /attendance/:userId
        ├── tasks.ts              # GET /tasks, /tasks/:id
        ├── clients.ts            # GET /clients, /clients/:id/invoices, /payments
        ├── leaves.ts             # GET /leaves
        ├── approvals.ts          # GET /approvals
        ├── locations.ts          # GET /locations, /locations/:id/*
        ├── whatsapp.ts           # GET/POST /whatsapp/logs, send-test, opt-in
        └── analytics.ts          # GET /analytics/* (occupancy, tasks, leave, attendance)
```

---

## Request Lifecycle

```mermaid
sequenceDiagram
    participant Client as External App
    participant MW as Auth Middleware
    participant SG as Scope Guard
    participant Route as Route Handler
    participant DB as Supabase

    Client->>MW: GET /api/v1/users<br/>x-api-key: erp_live_xxx
    MW->>MW: SHA-256 hash key
    MW->>DB: SELECT * FROM api_keys<br/>WHERE key_hash = ?
    DB-->>MW: { scopes, location_id, is_active, expires_at }
    
    alt Invalid / Expired / Revoked
        MW-->>Client: 401/403 JSON error
    end
    
    MW->>SG: Pass apiCtx to scope guard
    SG->>SG: Check scopes includes "read:users"
    
    alt Missing scope
        SG-->>Client: 403 "Insufficient scope"
    end
    
    SG->>Route: Proceed to handler
    Route->>DB: SELECT * FROM users<br/>WHERE location_id = ?<br/>LIMIT 20 OFFSET 0
    DB-->>Route: User rows + count
    Route-->>Client: { success, data, meta, error }
```

---

## Security Model

| Layer | Mechanism | Purpose |
|-------|-----------|---------|
| **Transport** | HTTPS (enforced by host) | Encrypt in transit |
| **Authentication** | SHA-256 hashed API keys | Verify caller identity |
| **Authorization** | `scopes[]` array | Restrict to specific endpoints |
| **Data Isolation** | `location_id` auto-filter | Prevent cross-hub data leakage |
| **Expiry** | `expires_at` timestamp | Time-bound key validity |
| **Revocation** | `is_active` flag | Instant key disablement |

> [!IMPORTANT]
> The API uses Supabase's **service-role key** (bypasses RLS) because it operates as a system-level service. Data isolation is enforced at the application layer via `location_id` filtering on every query.

---

## Endpoint Summary

### Public (No Auth)

| Endpoint | Response |
|----------|----------|
| `GET /health` | `{ status: "ok", timestamp }` |
| `GET /` | API info + version |

### Authenticated (All under `/api/v1/`)

| Endpoint | Scope | Filters |
|----------|-------|---------|
| `POST /auth/verify` | any | — |
| `GET /users` | `read:users` | `?role=`, `?is_active=` |
| `GET /users/:id` | `read:users` | — |
| `GET /attendance` | `read:attendance` | `?user_id=`, `?date=`, `?status=` |
| `GET /attendance/:userId` | `read:attendance` | — |
| `GET /tasks` | `read:tasks` | `?assigned_to=`, `?status=`, `?priority=` |
| `GET /tasks/:id` | `read:tasks` | — |
| `GET /clients` | `read:clients` | — |
| `GET /clients/:id/invoices` | `read:clients` | `?status=` |
| `GET /payments` | `read:payments` | — |
| `GET /leaves` | `read:leaves` | `?user_id=`, `?status=`, `?type=` |
| `GET /approvals` | `read:approvals` | `?workflow_type=`, `?status=` |
| `GET /locations` | `read:locations` | `?city=`, `?is_active=` |
| `GET /locations/:id` | `read:locations` | — |
| `GET /locations/:id/employees` | `read:users` | `?role=`, `?is_active=` |
| `GET /locations/:id/attendance` | `read:attendance` | `?date=`, `?status=` |
| `GET /locations/:id/occupancy` | `read:occupancy` | `?date=`, `?from=`, `?to=` |
| `GET /locations/:id/occupancy/live` | `read:occupancy` | — |
| `GET /analytics/attendance-summary` | `read:analytics` | `?month=`, `?location_id=` |
| `GET /analytics/task-completion` | `read:analytics` | `?location_id=` |
| `GET /analytics/leave-summary` | `read:analytics` | `?month=`, `?location_id=` |
| `GET /analytics/occupancy-summary` | `read:analytics` | `?month=`, `?year=`, `?location_id=` |
| `GET /analytics/occupancy-heatmap` | `read:analytics` | `?from=`, `?to=`, `?location_id=` |
| `GET /analytics/location-comparison` | `read:analytics` | `?from=`, `?to=` |
| `GET /whatsapp/logs` | `read:whatsapp_logs` | `?user_id=`, `?direction=` |
| `POST /whatsapp/opt-in` | `write:users` | — |
| `POST /whatsapp/send-test` | `write:whatsapp` | — |
| `GET /whatsapp/webhook` | — | Verification challenge |
| `POST /whatsapp/webhook` | — | Inbound messages receiver |

---

## Setup Steps

### 1. Run the SQL migration
Execute [001_api_keys.sql](file:///d:/codes3/sites/603-ERP/api/migrations/001_api_keys.sql) in your Supabase SQL Editor.

### 2. Generate an API key
```sql
SELECT * FROM generate_api_key(
  'My External Dashboard',
  ARRAY['read:users', 'read:attendance', 'read:tasks', 'read:analytics'],
  'admin-user-uuid-here',
  NULL,                        -- NULL = global access
  NOW() + INTERVAL '90 days'
);
```

> [!WARNING]
> The `raw_key` is shown **once**. Copy and store it securely.

### 3. Start the API
```bash
cd api
npm install
npm run dev
```

### 4. Test it
```bash
curl -H "x-api-key: erp_live_xxxx" http://localhost:8787/api/v1/users
```

---

## Deployment Options

| Platform | Command | Notes |
|----------|---------|-------|
| **Local (dev)** | `npm run dev` | Hot-reload via tsx |
| **Cloudflare Workers** | `npm run deploy:cf` | Set secrets via `wrangler secret put` |
| **Railway** | `npm run build && npm start` | Set env vars in dashboard |
| **Docker** | Build from `dist/` | Use `node dist/index.js` |

