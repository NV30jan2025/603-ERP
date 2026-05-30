---
title: "React SPA Migration Plan (Vite + React 19)"
status: draft
author: Antigravity
date: 2026-05-11
---

# Architecture Migration Plan: Next.js App Router to React 19 + Vite SPA

This document outlines the systematic, step-by-step transition of the 603-ERP platform from Next.js (App Router) to a clean, highly performing Single Page Application (SPA) built with React 19, Vite, and React Router Dom.

## Goals
1. Maintain **100% feature parity** (including custom bcrypt verification, audit logs, role permissions, and full operational modules like Attendance, Reports, Tasks, Assets, locations).
2. Retain **rich enterprise aesthetics** (Tailwind CSS v4 + custom inline design system tokens + Shadcn components + animations).
3. Implement **pure browser-side authentication and sessions** via `jose` and `localStorage`, bypassing standard GoTrue Supabase Auth for compatibility with the existing `public.users` schema.
4. Keep **actions completely clean** by running them directly on the client, replacing `"use server"` with pure client-side async functions.

---

## 1. File Structure Mapping

```
Existing (Next.js)                 => Target (Vite SPA)
------------------                 --------------------
package.json                       => package.json (update scripts, remove Next)
index.html                         => index.html (new main HTML shell)
vite.config.ts                     => vite.config.ts (new compiler config)
src/main.tsx                       => src/main.tsx (new entry point)
src/App.tsx                        => src/App.tsx (new central router structure)
src/app/globals.css                => src/app/globals.css (keeps premium styles)
src/app/actions/*                  => src/app/actions/* (client actions without "use server")
src/lib/auth/session.ts            => src/lib/auth/session.ts (client session store)
src/components/auth-provider.tsx   => src/components/auth-provider.tsx (dynamic client state)
```

---

## 2. Dependencies Analysis

All major libraries currently inside `package.json` are already standard React libraries:
- `@supabase/supabase-js`
- `@tanstack/react-table`
- `bcryptjs`
- `react-hook-form`
- `zod`
- `lucide-react`
- `sonner`
- `date-fns`
- `tailwind-merge`

We will install `@vitejs/plugin-react` and `vite`, and configure Vite scripts.

---

## 3. High-Fidelity Step-by-Step Task List

### Phase 1: Environment & Config Setup
- [ ] **Step 1.1**: Update `package.json` scripts to Vite commands (`dev`, `build`, `preview`).
- [ ] **Step 1.2**: Create `vite.config.ts` loading all environmental variables and injecting `process.env`.
- [ ] **Step 1.3**: Create root `index.html`.
- [ ] **Step 1.4**: Create `src/main.tsx` importing CSS and bootstrap.

### Phase 2: Client Session & Supabase Adapter Adaptations
- [ ] **Step 2.1**: Update `src/lib/supabase/client.ts` to instantiate a simple client with either Anon or Service Role key depending on env configuration.
- [ ] **Step 2.2**: Update `src/lib/auth/session.ts` to use `localStorage` for reading/writing decrypted JWT tokens.
- [ ] **Step 2.3**: Update `src/components/auth-provider.tsx` to handle client-side initialization state, `status` ("loading", "authenticated", "unauthenticated"), and exposure of `refreshSession()`.

### Phase 3: Action Conversions
- [ ] **Step 3.1**: Remove `"use server";` directives from all files under `src/app/actions/*.ts`.
- [ ] **Step 3.2**: Ensure they all utilize the updated client-side Supabase client for seamless browser-side queries.
- [ ] **Step 3.3**: Convert `src/app/actions/auth.ts` login and logout functions to use the new browser session helpers and trigger client router redirection.

### Phase 4: Main Router Setup (`src/App.tsx`)
- [ ] **Step 4.1**: Create `src/App.tsx` importing all page components.
- [ ] **Step 4.2**: Set up ProtectedRoutes and PublicOnlyRoutes to mimic the middleware rules exactly.
- [ ] **Step 4.3**: Implement the layout wrapping matching `src/app/(dashboard)/layout.tsx`.

### Phase 5: Routing Hooks Refactoring
- [ ] **Step 5.1**: Replace Next.js router imports (`next/navigation`, `next/link`) across components to use `react-router-dom` counterparts (`useNavigate`, `useLocation`, `Link`).
- [ ] **Step 5.2**: Test building the build bundle using `npm run build` to verify absolute clean compile.

---

## 4. Verification Checkpoints

1. **Clean Compile:** Vite bundles the code with no unresolved Next.js packages.
2. **Persistence:** Refreshing the dashboard does not clear the logged-in session.
3. **Redirection:** Unauthenticated users hitting `/dashboard` are immediately redirected to `/login`, and authenticated users hitting `/login` are sent to `/dashboard`.
4. **Data parity:** Checking attendance, audit logs, reports, and tasks successfully loads dynamically in the brand-new React SPA dashboard.
