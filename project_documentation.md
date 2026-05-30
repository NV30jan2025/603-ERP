# 603 Workved Spaces ERP/CRM — Professional Project Documentation

> **Document Version**: 1.0  
> **Date**: May 23, 2026  
> **Classification**: Confidential — For Internal Use, Outsourcing Quotations & Technical Handover  
> **Prepared By**: Software Architecture Consultancy Review

---

# SECTION 1 — Executive Summary

## 1.1 What This Project Does

**603 Workved Spaces ERP/CRM** is a comprehensive, multi-tenant Enterprise Resource Planning and Customer Relationship Management system purpose-built for **coworking space operations**. It digitizes and automates the entire operational lifecycle of multi-location coworking hubs — from employee attendance tracking with GPS verification to client billing, leave management, multi-step approval workflows, payroll processing, and AI-powered voice assistance.

## 1.2 Business Problem It Solves

Coworking space operators managing multiple physical locations face fragmented workflows across attendance, task management, billing, HR, and reporting. This system consolidates **all operational processes** into a single platform, eliminating spreadsheet-based tracking, manual approval chains, disconnected billing systems, and lack of operational visibility across locations.

## 1.3 Core Objectives

| # | Objective | Status |
|---|-----------|--------|
| 1 | Centralized multi-location workforce management | ✅ Implemented |
| 2 | GPS-verified attendance with automated flagging | ✅ Implemented |
| 3 | Role-based access control with 7 hierarchy levels | ✅ Implemented |
| 4 | Multi-step approval workflows (leaves, payments, documents) | ✅ Implemented |
| 5 | Client billing, invoicing, and payment verification | ✅ Implemented |
| 6 | Comprehensive HR lifecycle management | ✅ Implemented |
| 7 | Real-time operational analytics and reporting | ✅ Implemented |
| 8 | AI-powered voice assistant for ERP operations | ✅ Implemented |
| 9 | WhatsApp Business API integration for notifications | ✅ Implemented |
| 10 | External REST API for third-party integrations | ✅ Implemented |

## 1.4 Key Value Proposition

- **All-in-One Platform**: Replaces 5–8 standalone tools (attendance apps, HR software, invoicing tools, task managers, analytics dashboards)
- **Multi-Location Intelligence**: Cross-hub occupancy tracking, capacity forecasting, and location comparison analytics
- **Enterprise-Grade RBAC**: 200+ granular permissions across 31 modules with per-user overrides
- **Automation**: Scheduled background jobs for daily digests, missed checkout detection, weekly reports, leave accrual, and occupancy snapshots
- **AI Integration**: Voice-controlled ERP operations and intelligent chat assistant

---

# SECTION 2 — Project Overview

## 2.1 Main Modules (23 Modules)

```mermaid
graph TD
    A["603 ERP Platform"] --> B["Core Operations"]
    A --> C["HR & People"]
    A --> D["Finance"]
    A --> E["Workflow & Approvals"]
    A --> F["Enterprise Intelligence"]
    A --> G["AI & Integrations"]
    A --> H["System Administration"]
    
    B --> B1["Attendance<br/>GPS Check-in/out"]
    B --> B2["Tasks<br/>Kanban Board"]
    B --> B3["Reports<br/>8 Report Types"]
    B --> B4["Locations<br/>Multi-hub Management"]
    B --> B5["Assets<br/>Equipment Tracking"]
    
    C --> C1["Employees<br/>Profile & Lifecycle"]
    C --> C2["Leaves<br/>10 Leave Types"]
    C --> C3["Payroll<br/>Salary Processing"]
    C --> C4["Performance<br/>Reviews & Goals"]
    C --> C5["HR Operations<br/>Notes & Warnings"]
    
    D --> D1["Payments<br/>Recording & Verification"]
    D --> D2["Invoices<br/>Line Items & PDF"]
    D --> D3["Clients<br/>CRM Management"]
    
    E --> E1["Approvals<br/>Multi-step Chains"]
    E --> E2["Escalations<br/>Issue Tracking"]
    E --> E3["Communications<br/>Announcements"]
    
    F --> F1["Analytics Hub<br/>Charts & Heatmaps"]
    F --> F2["Occupancy<br/>Forecasting"]
    
    G --> G1["Voice Assistant<br/>Speech-to-Text AI"]
    G --> G2["WhatsApp<br/>Business API"]
    G --> G3["YOCC<br/>Community Integration"]
    G --> G4["REST API<br/>External Access"]
    
    H --> H1["Users<br/>CRUD & Impersonation"]
    H --> H2["Audit Logs<br/>Partitioned"]
    H --> H3["Settings<br/>API Key Management"]
    H --> H4["Security Events<br/>Monitoring"]
```

## 2.2 Core Workflows

### Attendance Workflow
1. Employee opens dashboard → GPS coordinates captured
2. System validates employee is within 200m (configurable) of assigned location
3. Check-in recorded with timestamp and GPS coordinates
4. System auto-derives status: **Present** (on time), **Late** (after threshold), **Half Day**, **Absent**
5. Automated flags generated: late, early leave, no checkout, suspicious location
6. Manager/HR reviews flagged entries → Approve/Reject/Correct
7. Missed checkouts auto-detected by nightly cron job

### Task Management (Kanban)
1. Admin/Manager creates task with priority and assignment mode (single/multi/location)
2. Task assigned to user(s), role(s), or entire location
3. Assignee updates: **Pending** → **In Progress** → **Completed**
4. Assigner reviews: **Completed** → **Reviewed** or **Rejected** (with reason)
5. Activity log tracks all state transitions

### Multi-Step Approval Workflow
1. Requester submits request (leave, payment, document, role change)
2. System creates approval chain based on hierarchy: HR → Manager → Director → Main Admin
3. Each step approver: **Approve** / **Reject** / **Escalate**
4. Full audit trail maintained at every step
5. Final approval triggers entity state change

### Financial Workflow
1. Admin generates invoice with line items and tax calculations
2. Invoice sent to client: **Draft** → **Sent**
3. Client records payment with method and receipt upload
4. Manager verifies payment: **Pending** → **Verified** / **Rejected**
5. Invoice marked **Paid** when linked payment is verified

## 2.3 Major User Roles

| Role | Hierarchy Level | Primary Responsibilities | User Count (Typical) |
|------|:-:|---|:-:|
| **Main Admin** | 100 | Full system access, global configuration, final approvals | 1–2 |
| **Director** | 90 | Strategic oversight, all reports, high-level approvals | 2–4 |
| **Manager** | 70 | Location management, task assignment, payment reviews | 3–8 |
| **HR** | 60 | Employee lifecycle, leave approvals, attendance auditing | 2–4 |
| **Community Manager** | 50 | Site operations, client interaction, task coordination | 4–10 |
| **Employee** | 30 | Task execution, reports, attendance | 20–100+ |
| **Client** | 10 | Payment viewing, invoice access, service requests | 50–500+ |

## 2.4 High-Level Feature Breakdown

| Category | Features | Complexity |
|----------|----------|:----------:|
| Authentication & Sessions | Custom JWT, bcrypt passwords, force password reset, impersonation | High |
| RBAC Permission System | 200+ permissions, 31 modules, DB-backed with static fallback, per-user overrides | Very High |
| Attendance Module | GPS check-in/out, multi-session, auto-flagging, calendar view, CSV export | High |
| Task Management | Kanban, multi-assignment, comments, attachments, activity log, review workflow | High |
| Reporting Module | 8 report types, structured entries, review pipeline, attachments | Medium |
| Payment & Invoicing | Payment recording, receipt uploads, verification, invoice builder, PDF templates | High |
| Leave Management | 10 leave types, multi-step approval, balance tracking, accrual automation | High |
| HR Module | Employee profiles, document management, warnings, status lifecycle, departments | High |
| Approval Workflow Engine | 8 workflow types, configurable steps, role-based chains, audit trail | Very High |
| Analytics & Dashboards | Role-adaptive dashboard, occupancy heatmaps, attendance/task/leave analytics | High |
| Communications | Announcements, pinning, acknowledgement tracking | Medium |
| Escalations | Priority-based issue tracking, assignment, resolution workflow | Medium |
| Payroll | Salary management, deductions, monthly processing | Medium |
| Performance Management | Reviews, self-assessment, manager assessment, goals, ratings | Medium |
| Voice Assistant | Web Speech API, AI chat, command execution, history | High |
| WhatsApp Integration | Business API, send/receive messages, opt-in, webhooks | High |
| REST API | Hono.js, API key auth, scoped access, 30+ endpoints | High |
| Occupancy Tracking | Hourly snapshots, capacity monitoring, forecasting | Medium |
| Audit & Security | Partitioned audit logs, security events, role change history | Medium |
| Asset Management | Equipment CRUD, status lifecycle, cost tracking | Low |
| System Settings | Configurable parameters, API key management, theme settings | Medium |

---

# SECTION 3 — Functional Requirements

## 3.1 Authentication & Session Management

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| AUTH-001 | Custom JWT-based authentication using HS256 (jose library) | MUST HAVE | ✅ |
| AUTH-002 | Password hashing with bcryptjs | MUST HAVE | ✅ |
| AUTH-003 | Session stored in browser sessionStorage (24-hour TTL) | MUST HAVE | ✅ |
| AUTH-004 | Force password reset on first login | MUST HAVE | ✅ |
| AUTH-005 | Admin impersonation of lower-role users | SHOULD HAVE | ✅ |
| AUTH-006 | Route protection with ProtectedRoute/PublicRoute guards | MUST HAVE | ✅ |
| AUTH-007 | Auto-redirect based on authentication state | MUST HAVE | ✅ |

## 3.2 Permission & Authorization System

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| PERM-001 | 7-level role hierarchy with numeric levels | MUST HAVE | ✅ |
| PERM-002 | 200+ granular permissions across 31 modules | MUST HAVE | ✅ |
| PERM-003 | Database-backed permissions (role_permissions table) | MUST HAVE | ✅ |
| PERM-004 | Per-user permission overrides (grant/revoke) | SHOULD HAVE | ✅ |
| PERM-005 | Static fallback permissions when DB unavailable | MUST HAVE | ✅ |
| PERM-006 | Hierarchy-aware authorization (can only manage lower roles) | MUST HAVE | ✅ |
| PERM-007 | Role-based navigation filtering | MUST HAVE | ✅ |
| PERM-008 | Permission-guarded UI components | MUST HAVE | ✅ |
| PERM-009 | Module access logging | SHOULD HAVE | ✅ |

## 3.3 Attendance Management

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| ATT-001 | GPS-based check-in with coordinate capture | MUST HAVE | ✅ |
| ATT-002 | Configurable geofence radius per location (default 200m) | MUST HAVE | ✅ |
| ATT-003 | Multiple check-in/check-out sessions per day | MUST HAVE | ✅ |
| ATT-004 | Automatic status derivation (Present/Late/Half Day/Absent) | MUST HAVE | ✅ |
| ATT-005 | Automated flagging (late, no checkout, suspicious location, etc.) | SHOULD HAVE | ✅ |
| ATT-006 | Calendar view with color-coded attendance | SHOULD HAVE | ✅ |
| ATT-007 | Manager/HR review and approval workflow | MUST HAVE | ✅ |
| ATT-008 | Attendance correction requests via approval chain | SHOULD HAVE | ✅ |
| ATT-009 | CSV export of attendance data | SHOULD HAVE | ✅ |
| ATT-010 | Missed checkout detection (nightly cron) | SHOULD HAVE | ✅ |
| ATT-011 | Per-role attendance permission matrix | MUST HAVE | ✅ |

## 3.4 Task Management

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| TASK-001 | Kanban board with drag-and-drop | MUST HAVE | ✅ |
| TASK-002 | Three assignment modes: single user, multi-user, location-wide | MUST HAVE | ✅ |
| TASK-003 | 4 priority levels (Low/Medium/High/Urgent) | MUST HAVE | ✅ |
| TASK-004 | 7-state lifecycle with review/rejection | MUST HAVE | ✅ |
| TASK-005 | Task comments system | SHOULD HAVE | ✅ |
| TASK-006 | File attachments on tasks | SHOULD HAVE | ✅ |
| TASK-007 | Activity log tracking all changes | SHOULD HAVE | ✅ |
| TASK-008 | Progress percentage tracking | NICE TO HAVE | ✅ |

## 3.5 Financial Management

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| FIN-001 | Payment recording with 6 methods (Cash/UPI/Bank/Card/Cheque/Other) | MUST HAVE | ✅ |
| FIN-002 | Receipt file upload to Supabase Storage | MUST HAVE | ✅ |
| FIN-003 | Payment verification workflow | MUST HAVE | ✅ |
| FIN-004 | Invoice creation with line items and tax calculation | MUST HAVE | ✅ |
| FIN-005 | Invoice status lifecycle (6 states) | MUST HAVE | ✅ |
| FIN-006 | Two invoice template styles (Classic/Modern) | SHOULD HAVE | ✅ |
| FIN-007 | Client-facing payment view (own payments only) | MUST HAVE | ✅ |
| FIN-008 | CSV export for accounting | SHOULD HAVE | ✅ |
| FIN-009 | INR currency default with multi-currency field | SHOULD HAVE | ✅ |

## 3.6 Leave Management

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| LEAVE-001 | 10 leave types (Casual, Sick, Earned, Unpaid, Maternity, etc.) | MUST HAVE | ✅ |
| LEAVE-002 | Multi-step approval chain (HR → Manager → Final) | MUST HAVE | ✅ |
| LEAVE-003 | Leave balance tracking per type per year | MUST HAVE | ✅ |
| LEAVE-004 | Automated monthly leave accrual (cron job) | SHOULD HAVE | ✅ |
| LEAVE-005 | Team leave calendar for managers | SHOULD HAVE | ✅ |

## 3.7 HR & Employee Lifecycle

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| HR-001 | Extended employee profiles (personal, bank, PAN, Aadhar) | MUST HAVE | ✅ |
| HR-002 | 5 employment types (Full-time, Part-time, Contract, Intern, Freelance) | MUST HAVE | ✅ |
| HR-003 | 7-state employee status lifecycle | MUST HAVE | ✅ |
| HR-004 | Document management with 10 document types | MUST HAVE | ✅ |
| HR-005 | Document verification workflow | SHOULD HAVE | ✅ |
| HR-006 | Reporting hierarchy (manager assignment) | MUST HAVE | ✅ |
| HR-007 | Confidential HR notes (7 types) | SHOULD HAVE | ✅ |
| HR-008 | Employee warnings with acknowledgement tracking | SHOULD HAVE | ✅ |
| HR-009 | Status change history with reasons | MUST HAVE | ✅ |
| HR-010 | 8 default departments | MUST HAVE | ✅ |

## 3.8 Approval Workflow Engine

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| APPR-001 | 8 workflow types | MUST HAVE | ✅ |
| APPR-002 | Configurable multi-step approval chains | MUST HAVE | ✅ |
| APPR-003 | Role-based approver assignment | MUST HAVE | ✅ |
| APPR-004 | Escalation capability | SHOULD HAVE | ✅ |
| APPR-005 | Complete audit trail at every step | MUST HAVE | ✅ |
| APPR-006 | Request expiry with timestamp | NICE TO HAVE | ✅ |

## 3.9 Reporting & Analytics

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| RPT-001 | 8 operational report types | MUST HAVE | ✅ |
| RPT-002 | Structured report entries | MUST HAVE | ✅ |
| RPT-003 | Report review pipeline (Submit → Review → Approve/Reject) | MUST HAVE | ✅ |
| RPT-004 | Role-adaptive dashboard with context-specific widgets | MUST HAVE | ✅ |
| RPT-005 | Attendance, task, leave, occupancy analytics | SHOULD HAVE | ✅ |
| RPT-006 | Occupancy heatmaps and forecasting | SHOULD HAVE | ✅ |
| RPT-007 | Cross-location comparison analytics | SHOULD HAVE | ✅ |

## 3.10 AI & Voice Assistant

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| AI-001 | Web Speech API voice-to-text input | NICE TO HAVE | ✅ |
| AI-002 | AI chat integration (GPT-4o-mini via HackClub API) | NICE TO HAVE | ✅ |
| AI-003 | Voice command execution for common ERP actions | NICE TO HAVE | ✅ |
| AI-004 | Command history tracking | NICE TO HAVE | ✅ |

## 3.11 External Integrations

| ID | Requirement | Priority | Status |
|---|---|:---:|:---:|
| INT-001 | WhatsApp Business API for notifications | SHOULD HAVE | ✅ |
| INT-002 | REST API with API key authentication | SHOULD HAVE | ✅ |
| INT-003 | 30+ API endpoints with scoped access | SHOULD HAVE | ✅ |
| INT-004 | YOCC community integration | NICE TO HAVE | ✅ |

---

# SECTION 4 — Technical Architecture

## 4.1 Architecture Diagram

```mermaid
graph TB
    subgraph "Client Layer"
        Browser["React 19 SPA<br/>Vite + TypeScript"]
        PWA["PWA Manifest<br/>Standalone Mode"]
    end
    
    subgraph "Hosting Layer"
        Vercel_FE["Vercel<br/>Frontend CDN"]
        Vercel_API["Vercel Edge<br/>Hono API"]
        CF["Cloudflare Workers<br/>Alternative API Host"]
    end
    
    subgraph "API Layer"
        Hono["Hono.js<br/>REST API Server"]
        AuthMW["Auth Middleware<br/>SHA-256 API Keys"]
        ScopeMW["Scope Guard<br/>Permission Check"]
    end
    
    subgraph "Backend Services"
        Supabase["Supabase Platform"]
        PG["PostgreSQL<br/>55+ Tables, RLS"]
        Storage["Supabase Storage<br/>7 Buckets"]
        Realtime["Supabase Realtime<br/>8 Tables"]
        Edge["Edge Functions<br/>6 Cron Jobs"]
        PGCron["pg_cron<br/>5 Scheduled Jobs"]
    end
    
    subgraph "External Services"
        HackClub["HackClub AI API<br/>GPT-4o-mini"]
        WhatsApp["Meta WhatsApp<br/>Business API"]
        WebSpeech["Web Speech API<br/>Browser Native"]
        GeoAPI["Geolocation API<br/>Browser Native"]
    end
    
    Browser --> Vercel_FE
    Browser --> Supabase
    Browser --> WebSpeech
    Browser --> GeoAPI
    Vercel_FE -->|"/api/ai-proxy/*"| HackClub
    Browser --> Vercel_API
    Vercel_API --> Hono
    Hono --> AuthMW --> ScopeMW
    Hono --> PG
    Supabase --> PG
    Supabase --> Storage
    Supabase --> Realtime
    Supabase --> Edge
    PG --> PGCron
    Edge --> WhatsApp
    Edge --> PG
```

## 4.2 Frontend Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 19.2.4 | UI framework |
| Vite | 8.0.12 | Build tool & dev server |
| TypeScript | 5.x | Type safety |
| Tailwind CSS | 4.x | Utility-first styling |
| Shadcn UI | 4.7.0 | Component library (Base-UI based) |
| React Router DOM | 7.15.0 | Client-side routing |
| React Hook Form | 7.75.0 | Form state management |
| Zod | 4.4.3 | Schema validation |
| TanStack React Table | 8.21.3 | Data tables with sorting/filtering/pagination |
| Lucide React | 1.14.0 | Icon library |
| date-fns | 4.1.0 | Date utilities |
| React Day Picker | 10.0.0 | Calendar component |
| cmdk | 1.1.1 | Command palette (Cmd+K) |
| Sonner | 2.0.7 | Toast notifications |
| next-themes | 0.4.6 | Dark/light theme toggle |
| jose | 6.2.3 | JWT signing/verification |
| bcryptjs | 3.0.3 | Password hashing |
| papaparse | 5.5.3 | CSV parsing |
| @huggingface/transformers | 4.2.0 | Client-side AI capabilities |
| class-variance-authority | 0.7.1 | Component variant management |
| clsx + tailwind-merge | Latest | Conditional class names |

## 4.3 Backend Stack

| Technology | Version | Purpose |
|-----------|---------|---------|
| Hono.js | Latest | Edge-first web framework |
| @hono/node-server | Latest | Local Node.js server |
| @supabase/supabase-js | 2.105.4 | Database client (service role) |
| TypeScript | 5.x | Type safety |
| tsx | Latest | TypeScript execution (dev) |
| dotenv | Latest | Environment variables |

## 4.4 Database

| Aspect | Detail |
|--------|--------|
| **Provider** | Supabase (managed PostgreSQL) |
| **Tables** | 55+ tables |
| **Security** | Row Level Security (RLS) enabled on all tables |
| **Extensions** | pg_cron (scheduled jobs) |
| **Partitioning** | Audit logs partitioned by month (2025-01 to 2027-12) |
| **Realtime** | 8 tables with realtime subscriptions |
| **Storage** | 7 buckets for file uploads |

## 4.5 Authentication Architecture

```mermaid
sequenceDiagram
    participant U as User Browser
    participant FE as React SPA
    participant SB as Supabase
    participant SS as Session Storage
    
    U->>FE: Enter email + password
    FE->>SB: Query users table by email
    SB-->>FE: User record (with password_hash)
    FE->>FE: bcrypt.compare(password, hash)
    alt Password Match
        FE->>FE: Create JWT (jose, HS256, 24h TTL)
        FE->>SS: Store encrypted JWT
        FE->>SB: Fetch user permissions from DB
        FE->>FE: Set activeUserPermissions
        FE-->>U: Redirect to /dashboard
    else Password Mismatch
        FE-->>U: Error: Invalid credentials
    end
```

> [!IMPORTANT]
> Authentication is handled **entirely client-side**. The password hash comparison occurs in the browser using bcryptjs. There is no server-side authentication endpoint — the SPA directly queries the `users` table via Supabase client with the anon key. This is a **significant security architecture concern** (see Section 8 & 14).

## 4.6 Deployment Architecture

| Component | Platform | Method |
|-----------|----------|--------|
| **Frontend SPA** | Vercel | Static build (`vite build`) + SPA rewrites |
| **REST API** | Vercel Edge Functions | Hono + `@hono/vercel` adapter |
| **REST API (Alt)** | Cloudflare Workers | Wrangler deploy |
| **Database** | Supabase Cloud | Managed PostgreSQL |
| **Storage** | Supabase Storage | 7 private buckets |
| **Edge Functions** | Supabase Edge | 6 Deno-based functions |
| **AI Proxy** | Vercel Rewrites | Proxy to HackClub AI API |
| **WhatsApp** | Meta Business API | Webhook on API server |

## 4.7 Infrastructure Requirements

| Resource | Specification |
|----------|---------------|
| Supabase Plan | Pro (for pg_cron, Edge Functions, storage) |
| Vercel Plan | Pro (for Edge Functions, bandwidth) |
| Domain | Custom domain for frontend + API |
| SSL | Automatic via Vercel/Supabase |
| CDN | Vercel Edge Network |
| WhatsApp | Meta Business Account + Phone Number |

---

# SECTION 5 — Database & Data Flow Analysis

## 5.1 Data Sources

| Source | Type | Description |
|--------|------|-------------|
| User Input (Browser) | Primary | All CRUD operations via forms |
| GPS Geolocation API | Automated | Attendance check-in coordinates |
| pg_cron Jobs | Automated | Daily digest, missed checkout, weekly report, leave accrual, occupancy snapshot |
| WhatsApp Webhooks | External | Inbound messages from WhatsApp |
| AI API | External | Chat responses from HackClub AI |

## 5.2 Schema Overview

### Table Count by Domain

| Domain | Tables | Key Relationships |
|--------|:------:|-------------------|
| Core (Users, Locations, Clients, Employees) | 5 | Users ↔ Locations, Clients ↔ Users, Employees ↔ Users |
| Attendance | 6 | Logs ↔ Sessions ↔ Flags ↔ Reviews ↔ Permissions ↔ Status Logs |
| Tasks | 5 | Tasks ↔ Assignments ↔ Comments ↔ Attachments ↔ Activity Logs |
| Reports | 4 | Reports ↔ Entries ↔ Attachments ↔ Reviews |
| Finance | 4 | Payments ↔ Receipts ↔ Invoices ↔ Verifications |
| HR | 5 | Employee Profiles ↔ Documents ↔ Status History ↔ HR Notes ↔ Warnings |
| Approvals | 3 | Requests ↔ Steps ↔ Logs |
| Leaves | 2 | Leave Requests ↔ Leave Balances |
| Permissions | 4 | Permissions ↔ Role Permissions ↔ User Permissions ↔ Module Access Logs |
| Communications | 1 | Announcements |
| Escalations | 1 | Escalation tracking |
| Payroll | 1 | Payroll records |
| Performance | 1 | Performance reviews |
| Occupancy | 2 | Occupancy Records ↔ Capacity History |
| Security/Audit | 3 | Audit Logs (partitioned) ↔ Security Events ↔ Role Change History |
| WhatsApp | 2 | Message Logs ↔ Opt-ins |
| AI | 2 | Voice Command History ↔ AI Conversation History |
| System | 3 | API Keys ↔ Notifications ↔ File Uploads ↔ Location User Assignments |
| **Total** | **~55** | |

## 5.3 Entity Relationship Diagram (Key Relationships)

```mermaid
erDiagram
    USERS ||--o{ EMPLOYEES : "has employee record"
    USERS ||--o{ CLIENTS : "has client record"
    USERS ||--o{ ATTENDANCE_LOGS : "records attendance"
    USERS ||--o{ TASKS : "assigned/created"
    USERS ||--o{ REPORTS : "submits"
    USERS ||--o{ LEAVE_REQUESTS : "requests"
    USERS ||--o{ APPROVAL_REQUESTS : "submits"
    USERS ||--o| EMPLOYEE_PROFILES : "has extended profile"
    USERS ||--o{ NOTIFICATIONS : "receives"
    
    LOCATIONS ||--o{ USERS : "assigned to"
    LOCATIONS ||--o{ CLIENTS : "belongs to"
    LOCATIONS ||--o{ EMPLOYEES : "works at"
    LOCATIONS ||--o{ ATTENDANCE_LOGS : "checked in at"
    LOCATIONS ||--o{ TASKS : "assigned to"
    LOCATIONS ||--o{ OCCUPANCY_RECORDS : "tracked"
    
    CLIENTS ||--o{ CLIENT_PAYMENTS : "makes"
    CLIENTS ||--o{ INVOICES : "billed"
    
    CLIENT_PAYMENTS ||--o{ PAYMENT_RECEIPTS : "has"
    CLIENT_PAYMENTS ||--o{ PAYMENT_VERIFICATIONS : "verified by"
    
    ATTENDANCE_LOGS ||--o{ ATTENDANCE_SESSIONS : "has sessions"
    ATTENDANCE_LOGS ||--o{ ATTENDANCE_FLAGS : "flagged"
    ATTENDANCE_LOGS ||--o{ ATTENDANCE_REVIEWS : "reviewed"
    
    TASKS ||--o{ TASK_ASSIGNMENTS : "assigned via"
    TASKS ||--o{ TASK_COMMENTS : "has comments"
    TASKS ||--o{ TASK_ATTACHMENTS : "has files"
    TASKS ||--o{ TASK_ACTIVITY_LOGS : "activity tracked"
    
    APPROVAL_REQUESTS ||--o{ APPROVAL_STEPS : "has steps"
    APPROVAL_REQUESTS ||--o{ APPROVAL_LOGS : "audit trail"
    LEAVE_REQUESTS ||--o| APPROVAL_REQUESTS : "linked"
    
    EMPLOYEE_PROFILES }o--|| USERS : "extends"
    EMPLOYEE_PROFILES }o--o| USERS : "reporting manager"
    USERS ||--o{ EMPLOYEE_DOCUMENTS : "has documents"
    
    DEPARTMENTS ||--o| USERS : "headed by"
    
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "assigned to roles"
    PERMISSIONS ||--o{ USER_PERMISSIONS : "overridden per user"
```

## 5.4 Data Flow Between Modules

| Flow | Source → Destination | Trigger | Data Exchanged |
|------|---------------------|---------|----------------|
| Attendance → Leave | User check-in | Manual correlation | Leave status reflected in attendance |
| Leave → Approval | Leave request creation | Automatic | Creates approval_request entity |
| Payment → Approval | Payment verification | Automatic | Creates payment_verification workflow |
| Attendance → Analytics | Hourly cron | Automated | Occupancy snapshots, attendance stats |
| Employee → HR Profile | Employee creation | Manual | Links employee record to extended profile |
| Task → Notification | Task assignment | Automatic | Notification to assignee |
| Attendance → Flags | Check-in/Missed checkout | Automated | Auto-generated flags with severity |
| Leave Balance → Accrual | Monthly cron | Automated | Credits leave days per type |

## 5.5 Data Dependencies

| Entity | Hard Dependencies | Soft Dependencies |
|--------|-------------------|-------------------|
| Users | None (root entity) | Locations (optional) |
| Employees | Users, Locations | Departments |
| Clients | Users, Locations | — |
| Attendance Logs | Users, Locations | Approval Requests |
| Tasks | Users (assigned_by) | Locations (optional) |
| Leave Requests | Users | Approval Requests |
| Client Payments | Clients, Users | Invoices |
| Invoices | Clients, Users | Client Payments |
| Approval Requests | Users | Any entity (polymorphic) |
| Employee Profiles | Users | Employees, Users (manager) |

## 5.6 Data Risks & Issues

> [!WARNING]
> **Risk 1: Client-Side Password Hashing**  
> Password hashes are fetched to the browser and compared client-side with bcryptjs. This exposes hashes to client-side code inspection and violates zero-trust principles.

> [!WARNING]
> **Risk 2: Service Role Key Exposure**  
> The `SUPABASE_SERVICE_ROLE_KEY` appears in `.env.local`, which could be exposed if not properly excluded from builds. The API uses service-role to bypass RLS, meaning all data isolation is application-level.

> [!CAUTION]
> **Risk 3: Session Secret Generation**  
> When `VITE_AUTH_SECRET` is not set, a random JWT signing secret is generated per browser session. This means sessions cannot survive browser restarts and are unique per tab, creating UX friction.

---

# SECTION 6 — API & Integration Documentation

## 6.1 Internal API (Hono.js REST API)

### Base URL
- **Local**: `http://localhost:8787`
- **Production**: `https://603-erp-api.vercel.app`

### Authentication
All authenticated endpoints require `x-api-key` header:
```
x-api-key: erp_live_xxxxxxxxxxxx
```

### Request Lifecycle

```mermaid
sequenceDiagram
    participant Client as External Client
    participant CORS as CORS Middleware
    participant Logger as Request Logger
    participant Auth as Auth Middleware
    participant Scope as Scope Guard
    participant Route as Route Handler
    participant DB as Supabase (Service Role)
    
    Client->>CORS: Request
    CORS->>Logger: Pass through
    Logger->>Auth: Log method, path
    Auth->>Auth: SHA-256 hash API key
    Auth->>DB: Lookup api_keys by hash
    DB-->>Auth: Key record
    Auth->>Auth: Validate active, not expired
    Auth->>Scope: Set apiCtx on context
    Scope->>Scope: Check required scope
    Scope->>Route: Authorized
    Route->>DB: Query with location_id filter
    DB-->>Route: Results
    Route-->>Client: JSON response
```

### Complete Endpoint Reference

#### Public Endpoints (No Auth)

| Method | Path | Response |
|--------|------|----------|
| `GET` | `/health` | `{ status: "ok", timestamp, version }` |
| `GET` | `/` | API info, endpoints list |

#### Authenticated Endpoints (`/api/v1/*`)

**Users**
| Method | Path | Scope | Query Params |
|--------|------|-------|-------------|
| `POST` | `/auth/verify` | any | — |
| `GET` | `/users` | `read:users` | `role`, `is_active`, `page`, `per_page` |
| `GET` | `/users/:id` | `read:users` | — |

**Attendance**
| Method | Path | Scope | Query Params |
|--------|------|-------|-------------|
| `GET` | `/attendance` | `read:attendance` | `user_id`, `date`, `status`, `page`, `per_page` |
| `GET` | `/attendance/:userId` | `read:attendance` | `page`, `per_page` |

**Tasks**
| Method | Path | Scope | Query Params |
|--------|------|-------|-------------|
| `GET` | `/tasks` | `read:tasks` | `assigned_to`, `status`, `priority`, `page`, `per_page` |
| `GET` | `/tasks/:id` | `read:tasks` | — |

**Clients & Finance**
| Method | Path | Scope | Query Params |
|--------|------|-------|-------------|
| `GET` | `/clients` | `read:clients` | `page`, `per_page` |
| `GET` | `/clients/:id/invoices` | `read:clients` | `status` |
| `GET` | `/payments` | `read:payments` | `page`, `per_page` |

**Leaves & Approvals**
| Method | Path | Scope | Query Params |
|--------|------|-------|-------------|
| `GET` | `/leaves` | `read:leaves` | `user_id`, `status`, `type` |
| `GET` | `/approvals` | `read:approvals` | `workflow_type`, `status` |

**Locations & Occupancy**
| Method | Path | Scope | Query Params |
|--------|------|-------|-------------|
| `GET` | `/locations` | `read:locations` | `city`, `is_active` |
| `GET` | `/locations/:id` | `read:locations` | — |
| `GET` | `/locations/:id/employees` | `read:users` | `role`, `is_active` |
| `GET` | `/locations/:id/attendance` | `read:attendance` | `date`, `status` |
| `GET` | `/locations/:id/occupancy` | `read:occupancy` | `date`, `from`, `to` |
| `GET` | `/locations/:id/occupancy/live` | `read:occupancy` | — |

**Analytics**
| Method | Path | Scope | Query Params |
|--------|------|-------|-------------|
| `GET` | `/analytics/attendance-summary` | `read:analytics` | `month`, `location_id` |
| `GET` | `/analytics/task-completion` | `read:analytics` | `location_id` |
| `GET` | `/analytics/leave-summary` | `read:analytics` | `month`, `location_id` |
| `GET` | `/analytics/occupancy-summary` | `read:analytics` | `month`, `year`, `location_id` |
| `GET` | `/analytics/occupancy-heatmap` | `read:analytics` | `from`, `to`, `location_id` |
| `GET` | `/analytics/location-comparison` | `read:analytics` | `from`, `to` |

**WhatsApp**
| Method | Path | Scope | Query Params |
|--------|------|-------|-------------|
| `GET` | `/whatsapp/logs` | `read:whatsapp_logs` | `user_id`, `direction` |
| `POST` | `/whatsapp/opt-in` | `write:users` | — |
| `POST` | `/whatsapp/send-test` | `write:whatsapp` | — |
| `GET` | `/whatsapp/webhook` | none | Meta challenge verification |
| `POST` | `/whatsapp/webhook` | none | Inbound message handler |

### Standard Response Format
```json
{
  "success": true,
  "data": [...],
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 150
  },
  "error": null
}
```

## 6.2 External APIs Consumed

| Service | API | Purpose | Auth Method |
|---------|-----|---------|-------------|
| **Supabase** | REST + Realtime + Storage | Database, files, subscriptions | Anon Key + Service Role Key |
| **HackClub AI** | `ai.hackclub.com/chat/completions` | GPT-4o-mini chat | API Key (`HACKCLUB_API_KEY`) |
| **Meta WhatsApp** | WhatsApp Cloud API | Send/receive messages | Access Token |
| **Web Speech API** | Browser native | Voice-to-text | None (browser permission) |
| **Geolocation API** | Browser native | GPS coordinates | None (browser permission) |

## 6.3 Webhooks

| Webhook | Provider | URL | Purpose |
|---------|----------|-----|---------|
| WhatsApp Inbound | Meta | `/api/v1/whatsapp/webhook` | Receive WhatsApp messages |
| WhatsApp Verification | Meta | `/api/v1/whatsapp/webhook` | Meta webhook challenge |

## 6.4 Supabase Edge Functions (Serverless Cron Jobs)

| Function | Schedule | Purpose |
|----------|----------|---------|
| `daily-digest` | Daily 9:00 AM | Send daily summary notifications |
| `missed-checkout` | Daily 10:00 PM | Flag employees with no checkout |
| `weekly-report` | Monday 8:00 AM | Weekly performance summary |
| `occupancy-snapshot` | Every hour | Record occupancy per location |
| `leave-accrual` | 1st of month | Credit monthly leave balances |
| `occupancy-forecast` | On-demand | Forecast occupancy from historical data |

## 6.5 Storage Buckets

| Bucket Name | Access | Purpose |
|-------------|--------|---------|
| `report-attachments` | Private | Report file uploads |
| `task-attachments` | Private | Task file uploads |
| `profile-images` | Private | User avatar images |
| `proof-documents` | Private | Attendance proof documents |
| `payment-receipts` | Private | Payment receipt scans |
| `employee-documents` | Private | HR documents (ID, contracts, etc.) |
| `hr-files` | Private | Confidential HR files |

---

# SECTION 7 — Business Logic Analysis

## 7.1 Core Business Logic

### 7.1.1 GPS-Based Attendance Validation
```
WHEN employee checks in:
  1. Request browser geolocation permission
  2. Capture GPS coordinates (latitude, longitude)
  3. Look up assigned location's GPS center and radius
     - Default radius: 200 meters
     - Configurable per location (max: 10,000m)
  4. Calculate haversine distance from employee to location
  5. IF distance <= radius:
     - Record check-in with coordinates
     - Determine status based on time
  6. ELSE:
     - Block check-in OR flag as "suspicious_location"
```

### 7.1.2 Attendance Status Derivation
```
Status Rules:
  - PRESENT: Check-in within expected work hours
  - LATE: Check-in after grace period
  - HALF_DAY: Check-in late + early checkout (< half workday)
  - ABSENT: No check-in recorded for the day
  - LEAVE: Approved leave request exists for the date
```

### 7.1.3 Multi-Step Approval Chain
```
Approval Chain for Leave Request:
  Step 1: HR (level 60) reviews → Approve/Reject
  Step 2: Manager (level 70) reviews → Approve/Reject
  Step 3: Director (level 90) reviews → Approve/Reject [if escalated]
  Step 4: Main Admin (level 100) reviews → Final Approve/Reject

Rules:
  - Approver must be strictly HIGHER in hierarchy than requester
  - Each step can approve, reject, or escalate
  - Rejection at any step cancels the request
  - Approval at final step triggers entity state change
  - Full audit log at every step
```

### 7.1.4 Leave Accrual Logic
```
Monthly Accrual (1st of each month):
  FOR each active employee:
    - Casual Leave: +1.5 days/month
    - Sick Leave: +1.0 days/month
    - Earned Leave: +1.25 days/month
  
  UPSERT into leave_balances:
    - Increment total_days
    - Keep used_days and pending_days unchanged
```

### 7.1.5 Invoice Calculation
```
Invoice Total Calculation:
  FOR each line_item in invoice.line_items:
    line_total = quantity × unit_price
  
  amount = SUM(all line_totals)
  tax_amount = computed separately (manual entry)
  total_amount = amount + tax_amount
```

## 7.2 Decision Flows

### Role-Based Navigation Filtering
```
FOR each menu group:
  FOR each menu item:
    IF item has no permission requirement → SHOW
    IF user's role permissions include item.permission → SHOW
    ELSE → HIDE
  
  IF group has no visible items → HIDE entire group
```

### Permission Check Priority
```
1. Check activeUserPermissions (in-memory, DB-fetched)
2. IF activeUserPermissions is empty:
   → Fall back to static ROLE_PERMISSIONS map
3. User permission overrides:
   → granted=true: ADD permission
   → granted=false: REMOVE permission
```

## 7.3 Automated Operations (Cron Jobs)

| Operation | Schedule | Logic |
|-----------|----------|-------|
| **Missed Checkout Detection** | Daily 10 PM | Query attendance_sessions WHERE status='checked_in' AND check_in_time < today. Insert attendance_flag with type='no_checkout'. |
| **Daily Digest** | Daily 9 AM | Per location: count present/absent/late, count pending tasks, count overdue items. Create notification per user. |
| **Weekly Report** | Monday 8 AM | Per location: calculate attendance %, task completion rate, pending items. Store as weekly report. |
| **Occupancy Snapshot** | Every hour | Per location: count users with status='checked_in'. Record in occupancy_records with timestamp and occupancy rate. |
| **Leave Accrual** | 1st of month | Per active employee: credit leave balances for casual (1.5), sick (1.0), earned (1.25) days. |

## 7.4 Dependencies

| Module | Depends On |
|--------|-----------|
| Attendance | Users, Locations, GPS API |
| Tasks | Users, Locations |
| Reports | Users, Locations |
| Payments | Clients, Users, Invoices |
| Invoices | Clients, Users |
| Leave Requests | Users, Approval Workflow, Leave Balances |
| Approvals | Users, Role Hierarchy |
| HR Operations | Users, Employee Profiles, Departments |
| Analytics | All operational tables |
| Voice Assistant | AI API, Speech API |
| WhatsApp | Meta API, Users (opt-in) |

---

# SECTION 8 — Security & Non-Functional Requirements

## 8.1 Security Analysis

### Current Security Measures

| Layer | Mechanism | Rating |
|-------|-----------|:------:|
| **Transport** | HTTPS (Vercel/Supabase) | ✅ Good |
| **API Authentication** | SHA-256 hashed API keys | ✅ Good |
| **API Authorization** | Scope-based access control | ✅ Good |
| **Data Isolation (API)** | Location-based query filtering | ⚠️ App-layer only |
| **Database RLS** | Enabled on all tables | ✅ Good |
| **Password Storage** | bcrypt hashing | ✅ Good |
| **JWT Sessions** | HS256 with 24h expiry | ⚠️ Client-side |
| **API Key Expiry** | Time-bound with `expires_at` | ✅ Good |
| **API Key Revocation** | `is_active` flag | ✅ Good |
| **Audit Logging** | Comprehensive, partitioned | ✅ Good |
| **Security Events** | 10 event types, 5 severity levels | ✅ Good |

### Critical Security Concerns

> [!CAUTION]
> **SEC-001: Client-Side Authentication**  
> Password hashes are transmitted to the browser for comparison. This exposes hashes to XSS attacks and browser developer tools. **Must migrate to server-side authentication.**

> [!CAUTION]
> **SEC-002: Credentials in .env.local**  
> The `.env.local` file contains Supabase service role key and API keys. If accidentally committed or exposed in build artifacts, this grants unrestricted database access.

> [!WARNING]
> **SEC-003: JWT Secret Management**  
> Without `VITE_AUTH_SECRET` configured, JWT signing secrets are randomly generated per browser session, creating inconsistency and no server-side validation capability.

> [!WARNING]
> **SEC-004: No Rate Limiting**  
> Neither the SPA nor the REST API implement rate limiting, making the system vulnerable to brute-force attacks and API abuse.

> [!WARNING]
> **SEC-005: CORS Configuration**  
> The API allows all origins (`*`), all methods, and all headers. This should be restricted to known frontend domains in production.

## 8.2 Scalability

| Aspect | Current State | Assessment |
|--------|--------------|:----------:|
| Database | Supabase managed PostgreSQL | ✅ Scales with plan |
| Frontend | Vercel Edge CDN | ✅ Auto-scales |
| API | Vercel Edge Functions | ✅ Auto-scales |
| Storage | Supabase Storage | ✅ Scales with plan |
| Realtime | Supabase Realtime | ⚠️ Connection limits per plan |
| Audit Log Growth | Partitioned by month | ✅ Good strategy |
| Search | No full-text search | ⚠️ Will degrade at scale |

## 8.3 Reliability

| Aspect | State | Notes |
|--------|:-----:|-------|
| Error Handling | ⚠️ | Try-catch with toast, but no global error boundary |
| Offline Support | ❌ | No service worker, no offline cache |
| Data Backups | ⚠️ | Depends on Supabase plan (daily backups on Pro) |
| Health Monitoring | ⚠️ | Only `/health` endpoint, no uptime monitoring |
| Retry Logic | ❌ | No retry on failed API calls |

## 8.4 Performance

| Aspect | State | Notes |
|--------|:-----:|-------|
| Code Splitting | ✅ | Vite chunks by vendor group (7 chunks) |
| Lazy Loading | ❌ | All routes eagerly loaded |
| Image Optimization | ❌ | No image optimization pipeline |
| API Pagination | ✅ | All list endpoints paginated |
| Database Indexing | ✅ | Comprehensive indexes on all query paths |
| Caching | ❌ | No client-side or server-side caching |
| Bundle Size | ⚠️ | @huggingface/transformers may add significant weight |

## 8.5 Logging & Monitoring

| Feature | Status | Implementation |
|---------|:------:|----------------|
| API Request Logging | ✅ | Hono middleware (method, path, status, duration) |
| Audit Logs | ✅ | audit_logs table, partitioned |
| Security Events | ✅ | security_events table |
| Module Access Logs | ✅ | module_access_logs table |
| Error Tracking | ❌ | No Sentry/Datadog integration |
| APM | ❌ | No performance monitoring |
| Uptime Monitoring | ❌ | No Pingdom/StatusPage |

## 8.6 Access Control Summary

| Role | Dashboard | Users | Locations | Tasks | Attendance | Finance | HR | Approvals | Analytics | Settings |
|------|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Main Admin | Full | CRUD | CRUD | CRUD | View All | Full | Full | Full | Full | Full |
| Director | Full | CRU | CRU | CRUD | Full | Full | Full | Full | Full | Read |
| Manager | Full | CRU | CRU | CRUD | Full | Full | CRU | Full | Full | Read |
| HR | Limited | CRU | Read | CRUD | Full | — | Full | CRU | Read | Read |
| Community Mgr | Limited | — | Read | CRU | Own+Location | Read | — | CR | Read | Read |
| Employee | Own | — | Read | RU | Own | — | — | CR | Read | Read |
| Client | Own | — | — | — | — | Own | — | — | — | Read |

---

# SECTION 9 — Development Scope Breakdown

## 9.1 Core Modules (MUST HAVE for MVP)

| # | Module | Complexity | Estimated Effort (1 dev) | Dependencies |
|---|--------|:----------:|:------------------------:|:-------------|
| 1 | Authentication & Session Management | Medium | 2 weeks | Supabase |
| 2 | RBAC Permission System | High | 3 weeks | Auth module |
| 3 | User Management (CRUD) | Medium | 1.5 weeks | Auth, RBAC |
| 4 | Location Management | Low | 1 week | — |
| 5 | Attendance (GPS Check-in/out) | High | 3 weeks | Users, Locations, GPS API |
| 6 | Task Management (Kanban) | High | 3 weeks | Users, Locations |
| 7 | Report Submission & Review | Medium | 2 weeks | Users, Locations |
| 8 | Dashboard (Role-Adaptive) | High | 3 weeks | All modules |
| **Subtotal** | | | **18.5 weeks** | |

## 9.2 Enterprise Modules (SHOULD HAVE)

| # | Module | Complexity | Estimated Effort (1 dev) | Dependencies |
|---|--------|:----------:|:------------------------:|:-------------|
| 9 | Client Management (CRM) | Medium | 1.5 weeks | Users, Locations |
| 10 | Employee Management & HR Profiles | High | 3 weeks | Users, Departments |
| 11 | Payment Recording & Verification | Medium | 2 weeks | Clients, Approvals |
| 12 | Invoice Builder | Medium | 2.5 weeks | Clients, Payments |
| 13 | Leave Management | High | 2.5 weeks | Users, Approvals, Leave Balances |
| 14 | Approval Workflow Engine | Very High | 4 weeks | Users, Role Hierarchy |
| 15 | Department Management | Low | 0.5 weeks | Users |
| 16 | Analytics Dashboard | High | 3 weeks | All operational modules |
| 17 | Audit Logging & Security Events | Medium | 2 weeks | All modules |
| **Subtotal** | | | **21 weeks** | |

## 9.3 Optional / Future Modules (NICE TO HAVE)

| # | Module | Complexity | Estimated Effort (1 dev) | Dependencies |
|---|--------|:----------:|:------------------------:|:-------------|
| 18 | Communications/Announcements | Low | 1 week | Users |
| 19 | Escalation Management | Medium | 1.5 weeks | Users |
| 20 | Payroll Processing | High | 3 weeks | HR, Attendance |
| 21 | Performance Reviews | Medium | 2.5 weeks | Users, HR |
| 22 | Voice Assistant (AI) | High | 3 weeks | AI API, Speech API |
| 23 | WhatsApp Integration | High | 3 weeks | Meta API, Users |
| 24 | REST API (External Access) | High | 3 weeks | All data modules |
| 25 | Occupancy Tracking & Forecasting | Medium | 2 weeks | Locations, Attendance |
| 26 | Asset Management | Low | 1 week | Locations |
| 27 | YOCC Integration | Low | 1 week | External service |
| 28 | Edge Functions (Cron Jobs) | Medium | 2 weeks | Supabase |
| **Subtotal** | | | **23 weeks** | |

## 9.4 Feature Grouping by Phase

| Phase | Modules | Duration (1 Dev) | Priority |
|-------|---------|:----------------:|:--------:|
| **Phase 1: Foundation** | Auth, RBAC, Users, Locations, Dashboard shell | 7 weeks | 🔴 Critical |
| **Phase 2: Operations** | Attendance (GPS), Tasks (Kanban), Reports | 8 weeks | 🔴 Critical |
| **Phase 3: Enterprise** | Clients, Payments, Invoices, Approvals | 10 weeks | 🟠 High |
| **Phase 4: HR** | Employees, Leaves, Departments, HR Operations | 8 weeks | 🟠 High |
| **Phase 5: Intelligence** | Analytics, Audit, Security, Occupancy | 7 weeks | 🟡 Medium |
| **Phase 6: Integrations** | REST API, WhatsApp, AI Voice, YOCC | 10 weeks | 🟡 Medium |
| **Phase 7: Polish** | Payroll, Performance, Communications, Escalations, Assets | 10 weeks | 🟢 Low |

---

# SECTION 10 — Team & Timeline Estimate

## 10.1 If Built by 1 Full-Stack Developer

| Phase | Duration | Cumulative |
|-------|:--------:|:----------:|
| Phase 1: Foundation | 7 weeks | 7 weeks |
| Phase 2: Operations | 8 weeks | 15 weeks |
| Phase 3: Enterprise | 10 weeks | 25 weeks |
| Phase 4: HR | 8 weeks | 33 weeks |
| Phase 5: Intelligence | 7 weeks | 40 weeks |
| Phase 6: Integrations | 10 weeks | 50 weeks |
| Phase 7: Polish | 10 weeks | 60 weeks |
| **Total** | | **~60 weeks (14 months)** |

> [!NOTE]
> Assumes a senior full-stack developer with experience in React, TypeScript, Supabase, and Hono.js. Includes testing and bug fixing but not design or project management.

## 10.2 If Built by 2 Developers

| Team Structure | Role |
|----------------|------|
| Developer 1 | Frontend (React, UI, forms, dashboards) |
| Developer 2 | Backend (API, database, integrations, auth) |

| Phase | Duration | Cumulative |
|-------|:--------:|:----------:|
| Phase 1+2: Foundation + Operations | 8 weeks | 8 weeks |
| Phase 3+4: Enterprise + HR | 10 weeks | 18 weeks |
| Phase 5+6: Intelligence + Integrations | 8 weeks | 26 weeks |
| Phase 7: Polish + QA | 6 weeks | 32 weeks |
| **Total** | | **~32 weeks (8 months)** |

## 10.3 If Built by an Agency Team (4–6 People)

| Team Structure | Role | Count |
|----------------|------|:-----:|
| Technical Lead / Architect | System design, code review, architecture | 1 |
| Senior Frontend Developer | React components, dashboards, forms | 1 |
| Senior Backend Developer | API, database, auth, integrations | 1 |
| Mid-Level Full-Stack | Feature modules, testing | 1–2 |
| UI/UX Designer | Design system, wireframes, prototypes | 0.5 |
| QA Engineer | Testing, bug tracking | 0.5 |
| Project Manager | Coordination, client communication | 0.5 |

| Phase | Duration | Cumulative |
|-------|:--------:|:----------:|
| Discovery & Design | 2 weeks | 2 weeks |
| Phase 1+2: Foundation + Operations | 4 weeks | 6 weeks |
| Phase 3+4: Enterprise + HR | 5 weeks | 11 weeks |
| Phase 5+6: Intelligence + Integrations | 4 weeks | 15 weeks |
| Phase 7: Polish + QA + UAT | 3 weeks | 18 weeks |
| Deployment + Handover | 1 week | 19 weeks |
| **Total** | | **~19 weeks (4.5 months)** |

## 10.4 Realistic Development Phases

```mermaid
gantt
    title 603 ERP Development Timeline (Agency Team)
    dateFormat  YYYY-MM-DD
    
    section Discovery
    Requirements & Design     :d1, 2026-01-01, 14d
    
    section Phase 1-2
    Auth & RBAC               :p1, after d1, 14d
    Users & Locations          :p2, after d1, 10d
    Attendance (GPS)           :p3, after p1, 14d
    Tasks (Kanban)             :p4, after p1, 14d
    Reports & Dashboard        :p5, after p2, 14d
    
    section Phase 3-4
    Clients & CRM              :p6, after p3, 10d
    Payments & Invoices        :p7, after p6, 14d
    Approval Engine            :p8, after p3, 21d
    Leaves & HR                :p9, after p8, 14d
    Employee Profiles          :p10, after p9, 10d
    
    section Phase 5-6
    Analytics Hub              :p11, after p10, 14d
    REST API                   :p12, after p10, 14d
    WhatsApp Integration       :p13, after p12, 14d
    AI Voice Assistant         :p14, after p11, 14d
    
    section Phase 7
    Payroll & Performance      :p15, after p13, 14d
    Polish & QA                :p16, after p15, 14d
    Deployment                 :p17, after p16, 7d
```

---

# SECTION 11 — Cost Estimation Framework

## 11.1 Development Cost Ranges

> [!NOTE]
> All estimates are in USD. Rates vary significantly by geography and developer seniority.

### By Developer Location

| Region | Rate Range (USD/hr) | 1 Dev (14mo) | 2 Dev (8mo) | Agency (4.5mo) |
|--------|:-------------------:|:------------:|:-----------:|:--------------:|
| **India** (Tier 1) | $15–$35/hr | $12K–$28K | $19K–$45K | $32K–$75K |
| **India** (Premium Agency) | $30–$60/hr | $24K–$48K | $38K–$77K | $54K–$108K |
| **Eastern Europe** | $40–$80/hr | $32K–$64K | $51K–$102K | $72K–$144K |
| **Southeast Asia** | $20–$45/hr | $16K–$36K | $26K–$58K | $36K–$81K |
| **Latin America** | $35–$70/hr | $28K–$56K | $45K–$90K | $63K–$126K |
| **US/UK/Australia** | $100–$200/hr | $80K–$160K | $128K–$256K | $180K–$360K |

### By Scope Tier

| Tier | Scope | Modules | Estimated Cost (India Premium) |
|------|-------|:-------:|:------------------------------:|
| **MVP** | Core operations only | 8 modules | $15K–$30K |
| **Standard** | + Enterprise features | 17 modules | $35K–$65K |
| **Full** | All features | 23+ modules | $54K–$108K |
| **Enterprise** | + Custom integrations, SLA | 23+ modules | $80K–$150K |

## 11.2 Recurring Infrastructure Costs

| Service | Plan | Monthly Cost |
|---------|------|:------------:|
| Supabase | Pro | $25/month |
| Vercel | Pro (Frontend) | $20/month |
| Vercel | Pro (API) | $20/month |
| Domain | Annual | ~$12/year |
| WhatsApp Business API | Meta pricing | $0.01–$0.05/message |
| HackClub AI API | Free tier | $0 |
| **Total Monthly** | | **~$65–$100/month** |

## 11.3 Cost Estimation Summary

| Item | Low | Mid | High |
|------|:---:|:---:|:----:|
| MVP Development (India, 1 dev) | $12K | $20K | $28K |
| Full Development (India, 2 devs) | $38K | $57K | $77K |
| Full Development (Agency, 4.5mo) | $54K | $81K | $108K |
| Year 1 Infrastructure | $780 | $900 | $1,200 |
| Year 1 Maintenance (10-15% of dev) | $5K | $8K | $12K |
| **Total Year 1 (Full, Agency)** | **$60K** | **$90K** | **$121K** |

---

# SECTION 12 — Risk Assessment

## 12.1 Technical Risks

| Risk | Severity | Likelihood | Impact | Mitigation |
|------|:--------:|:----------:|:------:|------------|
| **Client-side password authentication** | 🔴 Critical | High | Data breach | Migrate to server-side auth (Supabase Auth or custom API endpoint) |
| **Service role key exposure** | 🔴 Critical | Medium | Full DB access | Move sensitive operations to server-side API |
| **No automated testing** | 🟠 High | High | Regression bugs | Implement Vitest + Playwright test suites |
| **No rate limiting** | 🟠 High | Medium | DoS/brute force | Add rate limiting middleware |
| **CORS wildcard** | 🟡 Medium | Medium | CSRF attacks | Restrict to known origins |
| **No CI/CD pipeline** | 🟡 Medium | High | Deployment errors | Add GitHub Actions workflow |
| **No error tracking** | 🟡 Medium | High | Silent failures | Integrate Sentry or similar |
| **Huggingface bundle size** | 🟡 Medium | Medium | Slow page loads | Lazy-load or remove if unused |

## 12.2 Business Risks

| Risk | Severity | Likelihood | Mitigation |
|------|:--------:|:----------:|------------|
| **Single vendor lock-in (Supabase)** | 🟡 Medium | Medium | Abstract data layer, keep raw SQL migrations |
| **HackClub AI API reliability** | 🟡 Medium | Medium | Add fallback AI provider, graceful degradation |
| **WhatsApp API cost escalation** | 🟡 Medium | Low | Monitor message volume, implement opt-in controls |
| **Regulatory compliance (India)** | 🟠 High | Medium | PAN/Aadhar data requires compliance with IT Act and DPDP Act |

## 12.3 Scope Risks

| Risk | Severity | Likelihood | Mitigation |
|------|:--------:|:----------:|------------|
| **Feature creep** | 🟠 High | High | Enforce phase-gated delivery |
| **23+ modules is very wide scope** | 🟠 High | Medium | Prioritize MVP modules, defer optional features |
| **Complex permission system** | 🟡 Medium | Medium | Comprehensive test coverage for RBAC |
| **Multi-location complexity** | 🟡 Medium | Medium | Thorough data isolation testing |

## 12.4 Scaling Risks

| Risk | Severity | Likelihood | Mitigation |
|------|:--------:|:----------:|------------|
| **No client-side caching** | 🟡 Medium | High at scale | Implement React Query or SWR |
| **Supabase connection limits** | 🟡 Medium | Medium at 100+ users | Connection pooling, plan upgrade |
| **Audit log growth** | 🟢 Low | Medium | Already partitioned by month ✅ |
| **No search infrastructure** | 🟡 Medium | Medium at scale | Add Supabase full-text search or Meilisearch |

## 12.5 Data Risks

| Risk | Severity | Likelihood | Mitigation |
|------|:--------:|:----------:|------------|
| **PII data (PAN, Aadhar, bank details)** | 🔴 Critical | — | Encrypt at rest, implement data masking, audit access |
| **No data encryption at column level** | 🟠 High | — | Add pgcrypto for sensitive fields |
| **No data retention policy** | 🟡 Medium | — | Define retention periods, auto-purge old records |
| **Backup strategy unclear** | 🟡 Medium | — | Document backup/restore procedures |

## 12.6 Maintenance Risks

| Risk | Severity | Likelihood | Mitigation |
|------|:--------:|:----------:|------------|
| **No documentation for business logic** | 🟡 Medium | High | This document addresses it |
| **22 migration files, no versioning** | 🟡 Medium | Medium | Adopt Supabase CLI migration management |
| **Large page.tsx (42KB dashboard)** | 🟡 Medium | Medium | Refactor into smaller components |
| **Mixed naming conventions** | 🟢 Low | — | Code review standardization |

---

# SECTION 13 — Vendor Quotation Scope

## 13.1 Scope Document for Agency Quotation

### Project Title
**603 Workved Spaces — Enterprise Resource Planning & CRM System**

### Project Description
Build a comprehensive, multi-tenant ERP/CRM web application for managing multi-location coworking spaces. The system must handle attendance, task management, billing, HR operations, approval workflows, and analytics across multiple physical locations with 7 distinct user roles.

### Technical Requirements

| Requirement | Specification |
|-------------|---------------|
| **Frontend** | React SPA (Vite), TypeScript, Tailwind CSS, Shadcn UI |
| **Backend** | Hono.js REST API, TypeScript |
| **Database** | PostgreSQL (Supabase) with RLS |
| **Authentication** | Server-side JWT auth with bcrypt |
| **Hosting** | Vercel (frontend + API), Supabase (database + storage) |
| **Browser Support** | Chrome, Firefox, Safari, Edge (latest 2 versions) |
| **Mobile** | Responsive web design (no native app) |
| **Accessibility** | WCAG 2.1 AA compliance |

### Deliverables

| # | Deliverable | Description |
|---|-----------|-------------|
| 1 | **Authentication Module** | Login, logout, password reset, impersonation, session management |
| 2 | **RBAC System** | 7 roles, 200+ permissions, DB-backed with static fallback |
| 3 | **User Management** | CRUD, role assignment, activation/deactivation |
| 4 | **Location Management** | Multi-location CRUD with GPS coordinates and capacity |
| 5 | **Attendance Module** | GPS check-in/out, multi-session, auto-flagging, calendar, export |
| 6 | **Task Management** | Kanban board, multi-assignment, comments, attachments, review |
| 7 | **Report Module** | 8 report types, structured entries, review pipeline |
| 8 | **Client CRM** | Client management, company profiles, plan tracking |
| 9 | **Payment System** | Payment recording, receipt upload, verification workflow |
| 10 | **Invoice Builder** | Line items, tax calculation, PDF generation, 2 templates |
| 11 | **Leave Management** | 10 types, multi-step approval, balance tracking, accrual |
| 12 | **HR Module** | Employee profiles, documents, warnings, status lifecycle |
| 13 | **Approval Engine** | 8 workflow types, multi-step chains, audit trail |
| 14 | **Analytics Dashboard** | Role-adaptive, attendance/task/leave/occupancy analytics |
| 15 | **REST API** | 30+ endpoints, API key auth, scoped access |
| 16 | **Background Jobs** | 6 scheduled edge functions (cron jobs) |
| 17 | **Communications** | Announcements, pinning, acknowledgement |
| 18 | **Escalations** | Issue tracking, assignment, resolution |
| 19 | **Audit & Security** | Audit logs (partitioned), security events, role history |
| 20 | **Asset Management** | Equipment tracking, status lifecycle |

### Optional Add-ons (Quote Separately)

| # | Add-on | Description |
|---|--------|-------------|
| A | **WhatsApp Integration** | Meta Business API for notifications |
| B | **AI Voice Assistant** | Web Speech API + GPT-4o-mini chat |
| C | **Payroll Module** | Salary processing, deductions, monthly runs |
| D | **Performance Reviews** | Self-assessment, manager review, goals |
| E | **Occupancy Forecasting** | ML-based occupancy prediction |
| F | **YOCC Integration** | External community platform integration |

### Acceptance Criteria
1. All 20 core modules functional with documented test coverage
2. Role-based access verified for all 7 roles
3. GPS attendance accuracy within 200m configurable radius
4. Sub-3-second page load time on 4G connection
5. Responsive design working on 320px–2560px viewports
6. Production deployment on Vercel + Supabase
7. API documentation with Postman/OpenAPI collection
8. Source code with README and setup guide

### Timeline Expectation
- **MVP (Modules 1–8)**: 6–8 weeks
- **Standard (Modules 1–14)**: 12–16 weeks
- **Full (Modules 1–20)**: 16–20 weeks
- **Full + Add-ons**: 20–24 weeks

---

# SECTION 14 — Recommendations

## 14.1 Critical Architecture Improvements

### 🔴 Priority 1: Migrate Authentication to Server-Side

**Current**: Password hashes fetched to browser, compared client-side with bcryptjs.  
**Recommended**: Move authentication to a server-side API endpoint or migrate to Supabase Auth.

```diff
- Browser fetches user record with password_hash
- Browser runs bcrypt.compare() client-side
+ API endpoint receives credentials
+ Server validates with bcrypt.compare()
+ Server issues signed JWT
+ Browser stores token only
```

**Effort**: 1–2 weeks  
**Impact**: Eliminates the most critical security vulnerability

### 🔴 Priority 2: Remove Service Role Key from Frontend

**Current**: `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` accessible to Vite.  
**Recommended**: Use service role key only in server-side API; frontend should use anon key with proper RLS policies.

**Effort**: 2–3 weeks (requires RLS policy audit and refinement)

### 🔴 Priority 3: Add Automated Testing

**Current**: No test framework; only manual test scripts.  
**Recommended**: 
- **Unit Tests**: Vitest for permission engine, business logic
- **Component Tests**: React Testing Library for critical UI flows
- **E2E Tests**: Playwright for login, attendance, task workflows
- **Target**: 60%+ code coverage for business logic

**Effort**: 3–4 weeks initial setup + ongoing

## 14.2 Architecture Refactoring

### 🟠 Priority 4: Implement React Query/TanStack Query

**Current**: Direct Supabase calls in `useEffect` with manual loading/error state.  
**Recommended**: Adopt TanStack Query for:
- Automatic caching
- Background refetching
- Optimistic updates
- Query invalidation
- Loading/error states

**Effort**: 2–3 weeks

### 🟠 Priority 5: Route-Level Code Splitting

**Current**: All 23 page components eagerly loaded in App.tsx.  
**Recommended**: Use `React.lazy()` with `Suspense` for each dashboard page.

```typescript
const AttendancePage = React.lazy(() => import('@/app/(dashboard)/dashboard/attendance/page'));
```

**Effort**: 1 day

### 🟠 Priority 6: Decompose 42KB Dashboard Page

**Current**: `page.tsx` is 42KB with role-adaptive logic inline.  
**Recommended**: Extract role-specific dashboard views into separate components:
- `AdminDashboard.tsx`
- `ManagerDashboard.tsx`
- `EmployeeDashboard.tsx`
- `ClientDashboard.tsx`

**Effort**: 1 week

## 14.3 Missing Systems

| System | Priority | Description | Effort |
|--------|:--------:|-------------|:------:|
| **CI/CD Pipeline** | 🔴 High | GitHub Actions for lint, build, test, deploy | 1 week |
| **Error Tracking** | 🔴 High | Sentry integration for frontend + API | 2 days |
| **Rate Limiting** | 🔴 High | API rate limiting middleware | 2 days |
| **Uptime Monitoring** | 🟠 Medium | UptimeRobot or Checkly for health endpoints | 1 day |
| **API Documentation** | 🟠 Medium | OpenAPI/Swagger spec generation | 1 week |
| **Data Encryption** | 🟠 Medium | pgcrypto for PAN/Aadhar/bank details | 1 week |
| **Notification Preferences** | 🟡 Medium | User-configurable notification channels | 1 week |
| **Data Export/GDPR** | 🟡 Medium | User data export and deletion capability | 1 week |
| **Multi-Language Support** | 🟡 Low | i18n framework for Hindi/English | 2 weeks |
| **Mobile Native App** | 🟡 Low | React Native or Flutter companion app | 8–12 weeks |

## 14.4 MVP vs Future Scope

### MVP Scope (8 Modules, 6–8 Weeks)
Must include to be a viable product:

1. ✅ Server-side Authentication (refactored)
2. ✅ RBAC Permission System
3. ✅ User Management
4. ✅ Location Management
5. ✅ GPS Attendance (check-in/out + calendar)
6. ✅ Task Management (Kanban)
7. ✅ Basic Report Submission
8. ✅ Role-Adaptive Dashboard

### Phase 2 (Add 6 Modules, +6–8 Weeks)
High-value enterprise features:

9. Client Management
10. Payment & Invoice System
11. Leave Management with Approvals
12. Employee HR Profiles
13. Approval Workflow Engine
14. Basic Analytics

### Phase 3 (Add 6 Modules, +4–6 Weeks)
Operational maturity:

15. REST API for External Access
16. Audit Logging & Security
17. Communications/Announcements
18. Escalation Management
19. Background Cron Jobs
20. Asset Management

### Phase 4 (Add 5 Modules, +4–6 Weeks)
Advanced capabilities:

21. WhatsApp Integration
22. AI Voice Assistant
23. Payroll Processing
24. Performance Reviews
25. Occupancy Forecasting

## 14.5 Technology Recommendations

| Current | Recommended Alternative | Reason |
|---------|------------------------|--------|
| Client-side auth | Supabase Auth or server-side JWT | Security |
| No state management | TanStack Query | Performance, UX |
| No testing framework | Vitest + Playwright | Reliability |
| No CI/CD | GitHub Actions | Deployment safety |
| No error tracking | Sentry | Observability |
| Console logging | Structured logging (Pino) | Debugging |
| No API docs | Hono OpenAPI / Swagger | Developer experience |
| Manual migrations | Supabase CLI migrations | Schema management |

---

# Appendix A — File Structure Map

```
603-ERP/
├── .env.local                    # Environment variables (Supabase, API keys)
├── package.json                  # Frontend dependencies (React 19, Vite 8)
├── vite.config.ts                # Vite config with vendor chunking
├── tsconfig.json                 # TypeScript configuration
├── vercel.json                   # Frontend deployment + AI proxy
├── index.html                    # SPA entry point
│
├── src/
│   ├── main.tsx                  # React entry point
│   ├── App.tsx                   # Router + route guards
│   ├── middleware.ts             # Request middleware
│   │
│   ├── app/
│   │   ├── globals.css           # Design tokens + Tailwind v4
│   │   ├── layout.tsx            # Root layout
│   │   ├── manifest.ts           # PWA manifest
│   │   ├── (auth)/
│   │   │   ├── layout.tsx        # Auth layout (gradient bg)
│   │   │   ├── login/page.tsx    # Login page
│   │   │   └── reset-password/   # Password reset
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx        # Dashboard layout (sidebar + header)
│   │   │   └── dashboard/
│   │   │       ├── page.tsx      # Main dashboard (42KB, role-adaptive)
│   │   │       ├── attendance/   # GPS check-in/out
│   │   │       ├── tasks/        # Kanban board
│   │   │       ├── reports/      # Report submission
│   │   │       ├── payments/     # Payment management
│   │   │       ├── invoices/     # Invoice builder
│   │   │       ├── leaves/       # Leave management
│   │   │       ├── approvals/    # Approval center
│   │   │       ├── users/        # User CRUD
│   │   │       ├── locations/    # Location management
│   │   │       ├── clients/      # Client CRM
│   │   │       ├── employees/    # Employee management
│   │   │       ├── analytics/    # Analytics hub
│   │   │       ├── audit/        # Audit logs
│   │   │       ├── settings/     # System settings
│   │   │       ├── communications/ # Announcements
│   │   │       ├── escalations/  # Issue tracking
│   │   │       ├── payroll/      # Payroll processing
│   │   │       ├── performance/  # Reviews & goals
│   │   │       ├── voice-assistant/ # AI voice
│   │   │       ├── assets/       # Asset tracking
│   │   │       └── yocc/         # YOCC integration
│   │   └── actions/              # Server actions
│   │
│   ├── components/
│   │   ├── ui/                   # Shadcn UI primitives (20+ components)
│   │   ├── layout/               # Sidebar, header, mobile nav
│   │   ├── shared/               # DataTable, DatePicker, StatCard, etc.
│   │   ├── dashboard/            # Domain components
│   │   │   ├── attendance/       # Attendance-specific components
│   │   │   ├── finance/          # Payment/invoice components
│   │   │   ├── hr/               # HR-specific components
│   │   │   ├── payments/         # Payment list/verification
│   │   │   ├── system/           # Audit/settings components
│   │   │   └── workflow/         # Approval components
│   │   ├── ai/                   # Chat widget, messages
│   │   ├── auth-provider.tsx     # Auth context
│   │   └── providers.tsx         # Global providers
│   │
│   ├── hooks/
│   │   ├── use-permission.ts     # Permission check hook
│   │   ├── use-realtime.ts       # Supabase realtime hook
│   │   ├── use-mobile.ts         # Responsive breakpoint hook
│   │   └── use-speech-recognition.ts # Voice input hook
│   │
│   ├── lib/
│   │   ├── auth/
│   │   │   ├── session.ts        # JWT session management
│   │   │   ├── permission-engine.ts # Centralized RBAC engine
│   │   │   ├── authorization.ts  # Auth middleware
│   │   │   └── permissions.ts    # Permission constants
│   │   ├── supabase/
│   │   │   ├── client.ts         # Browser Supabase client
│   │   │   ├── server.ts         # SSR Supabase client
│   │   │   └── admin.ts          # Service role client
│   │   ├── ai/
│   │   │   └── chat.ts           # HackClub AI integration
│   │   ├── constants.ts          # GPS settings, location config
│   │   ├── navigation.ts         # Role-based nav menus
│   │   ├── utils.ts              # cn() utility
│   │   └── export-utils.ts       # CSV export
│   │
│   └── types/
│       └── index.ts              # All types (1054 lines, 55+ interfaces)
│
├── api/                          # Hono.js REST API
│   ├── package.json              # API dependencies
│   ├── wrangler.toml             # Cloudflare Workers config
│   ├── src/
│   │   ├── index.ts              # API entry point
│   │   ├── lib/                  # Supabase client, hashing, pagination
│   │   ├── middleware/           # Auth + scope guard
│   │   ├── routes/              # 10 route modules
│   │   ├── types/               # API type definitions
│   │   └── whatsapp/            # WhatsApp handlers
│   ├── migrations/              # API-specific SQL (3 files)
│   └── seed_all_permissions.js  # Permission seeder (217 permissions)
│
├── supabase/
│   ├── functions/               # 6 Edge Functions
│   │   ├── daily-digest/
│   │   ├── missed-checkout/
│   │   ├── weekly-report/
│   │   ├── occupancy-snapshot/
│   │   ├── occupancy-forecast/
│   │   └── leave-accrual/
│   └── migrations/              # 22 SQL migration files
│
└── docs/                        # Documentation directory
```

---

# Appendix B — Permission Matrix (All 31 Modules)

| Module | Main Admin | Director | Manager | HR | Community Mgr | Employee | Client |
|--------|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| users | CRUD | CRU | CRU | CRU | — | — | — |
| locations | CRUD | CRU | CRU | R | R | R | — |
| clients | CRUD | CRU | CRUD | — | CRU | — | — |
| employees | CRUD | CRU | CRU | CRU | — | — | — |
| tasks | CRUD+A | CRUD+A | CRUD+A | CRUD+A | CRU | RU | — |
| reports | CRU | CRU | R | CR | CRU | CR | — |
| attendance | RUAE | CRUAE | CRUAE | CRUAE | CRU | CRU | — |
| payments | CRUD+AE | CRU+AE | CRUD+AE | — | R | — | CR |
| invoices | CRUD+E | CRU+E | CRU+E | — | R | — | R |
| approvals | CRUD+A | CRUD+A | CRUD+A | CRU+A | CR | CR | — |
| leaves | CRA+E | RA+E | RA+E | CRA | CR | CR | — |
| hr | CRUD+E | CRU+E | CRU | CRU | — | — | — |
| departments | CRUD | CRU | CRU | R | — | — | — |
| employee_profiles | CRU | CRU | CRU | CRU | R | R | — |
| employee_documents | CRU+A | CRU+A | CRU+A | CRU+A | R | CR | — |
| communications | CRUD+P | CRUD+P | CRU+P | CRU | CR | CR | R |
| escalations | CRUD+R | CRUD+R | CRUD+R | CRUD+R | R | R | — |
| payroll | CRUD+AE | CRUD+AE | CRUD+AE | CRUD+AE | — | — | — |
| performance | CRUD+F | CRUD+F | CRUD+F | CRUD+F | — | R | — |
| analytics | RVE | RVE | RVE | RV | RV | RV | — |
| audit | R | R | — | — | — | — | — |
| settings | RU | R | R | R | R | R | R |
| security | RE | RE | R | — | — | — | — |
| voice_assistant | — | Full | Full | Access | Access | Access | — |
| whatsapp_logs | R | R | R | R | — | — | — |
| leave_accrual | RVE | RVE | RVE | RVE | — | — | — |
| leave_balances | CRUD | CRUD | CRUD | CRUD | R | R | — |
| occupancy_forecast | RV | RV | — | — | — | — | — |
| api_keys | CRD | CRD | — | — | — | — | — |
| assets | CRUD | CRUD | CRU | — | RU | — | — |
| yocc | CRUD | — | — | — | — | — | — |

*Legend: C=Create, R=Read, U=Update, D=Delete, A=Approve, E=Export, P=Pin, F=Finalize, V=View*

---

> **End of Document**  
> *This documentation was generated through comprehensive reverse-engineering of the 603 Workved Spaces ERP codebase. All estimates and assessments are based on observed code complexity, architecture analysis, and industry benchmarking. Actual costs and timelines may vary based on specific vendor capabilities and regional pricing.*
