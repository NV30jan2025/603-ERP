# 603 ERP — REST API

Production-grade REST API for the 603 Coworking ERP system. Exposes read-only endpoints for users, attendance, tasks, clients, invoices, payments, leaves, approvals, and analytics.

## Architecture

```
External App ──► x-api-key header ──► SHA-256 hash ──► api_keys table lookup
                                                        │
                                                        ├─ scopes[] ──► scopeGuard
                                                        └─ location_id ──► auto-filter queries
```

- **Auth**: API key based (no JWT). Keys are SHA-256 hashed in the database.
- **Scoping**: Each key is optionally locked to a `location_id` — every query automatically filters by it.
- **Permissions**: Granular `scopes[]` array controls which endpoints a key can access.

## Quick Start

```bash
cd api
npm install
cp .env.example .env
# Edit .env with your Supabase credentials

# Run the api_keys migration in Supabase SQL Editor:
# → migrations/001_api_keys.sql

npm run dev
# → http://localhost:8787
```

## Generate an API Key

Run this in Supabase SQL Editor:

```sql
SELECT * FROM generate_api_key(
  'My Dashboard',                              -- label
  ARRAY['read:users', 'read:attendance',
        'read:tasks', 'read:analytics'],       -- scopes
  'your-admin-user-uuid',                      -- created_by
  NULL,                                        -- location_id (NULL = global)
  NOW() + INTERVAL '90 days'                   -- expires_at
);
```

Save the `raw_key` from the output — it's shown **once**.

## Endpoints

| Method | Path | Scope | Description |
|--------|------|-------|-------------|
| GET | `/health` | — | Health check |
| POST | `/api/v1/auth/verify` | — | Verify key, return scopes |
| GET | `/api/v1/users` | `read:users` | List users |
| GET | `/api/v1/users/:id` | `read:users` | Single user |
| GET | `/api/v1/attendance` | `read:attendance` | Attendance logs |
| GET | `/api/v1/attendance/:userId` | `read:attendance` | User attendance |
| GET | `/api/v1/tasks` | `read:tasks` | Task list |
| GET | `/api/v1/tasks/:id` | `read:tasks` | Single task |
| GET | `/api/v1/clients` | `read:clients` | Client list |
| GET | `/api/v1/clients/:id/invoices` | `read:clients` | Client invoices |
| GET | `/api/v1/payments` | `read:payments` | Payment records |
| GET | `/api/v1/leaves` | `read:leaves` | Leave requests |
| GET | `/api/v1/approvals` | `read:approvals` | Approval chain |
| GET | `/api/v1/locations` | `read:locations` | List locations |
| GET | `/api/v1/locations/:id` | `read:locations` | Single location & occupancy |
| GET | `/api/v1/locations/:id/employees` | `read:users` | Location employees |
| GET | `/api/v1/locations/:id/attendance` | `read:attendance` | Location attendance |
| GET | `/api/v1/locations/:id/occupancy` | `read:occupancy` | Location occupancy log |
| GET | `/api/v1/locations/:id/occupancy/live` | `read:occupancy` | Realtime hub occupancy status |
| GET | `/api/v1/analytics/attendance-summary` | `read:analytics` | Monthly attendance stats |
| GET | `/api/v1/analytics/task-completion` | `read:analytics` | Task statistics |
| GET | `/api/v1/analytics/leave-summary` | `read:analytics` | Leave stats breakdown |
| GET | `/api/v1/analytics/occupancy-summary` | `read:analytics` | Monthly occupancy average & peaks |
| GET | `/api/v1/analytics/occupancy-heatmap` | `read:analytics` | Day/hour occupancy distribution |
| GET | `/api/v1/analytics/location-comparison` | `read:analytics` | Hub comparative reports |
| GET | `/api/v1/whatsapp/logs` | `read:whatsapp_logs` | WhatsApp outbound log database |
| POST | `/api/v1/whatsapp/opt-in` | `write:users` | Opt user in to WhatsApp messages |
| POST | `/api/v1/whatsapp/send-test` | `write:whatsapp` | Admin WhatsApp message test tool |
| GET | `/api/v1/whatsapp/webhook` | — | Public verification callback (Meta) |
| POST | `/api/v1/whatsapp/webhook` | — | Public incoming webhook receiver |

## Query Parameters

All list endpoints support:
- `?page=1` — Page number (default: 1)
- `?per_page=20` — Items per page (default: 20, max: 100)

Additional filters per endpoint:
- **Users**: `?role=`, `?is_active=`
- **Attendance**: `?user_id=`, `?location_id=`, `?date=`, `?status=`
- **Tasks**: `?assigned_to=`, `?status=`, `?priority=`
- **Leaves**: `?user_id=`, `?status=`, `?type=`
- **Approvals**: `?workflow_type=`, `?status=`, `?requester_id=`
- **Analytics**: `?location_id=`, `?month=2026-05`

## Response Format

```json
{
  "success": true,
  "data": [...],
  "meta": {
    "total": 42,
    "page": 1,
    "per_page": 20,
    "location_id": "uuid-or-null"
  },
  "error": null
}
```

## Deployment

### Cloudflare Workers
```bash
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_KEY
npm run deploy:cf
```

### Railway / Node.js
```bash
npm run build
npm start
```

## Available Scopes

| Scope | Access |
|-------|--------|
| `read:users` | User profiles |
| `read:attendance` | Check-in/out logs |
| `read:tasks` | Task assignments |
| `read:clients` | Client & invoice data |
| `read:payments` | Payment records |
| `read:leaves` | Leave requests |
| `read:approvals` | Approval workflows |
| `read:analytics` | Aggregated analytics |
