// ============================================
// Hono Router — API HTML Documentation
// ============================================
import { Hono } from "hono";

const docs = new Hono();

docs.get("/", (c) => {
  const html = `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>603 ERP — REST API Documentation</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⚡</text></svg>">
  <!-- Fonts -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,600&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['"Plus Jakarta Sans"', 'sans-serif'],
            mono: ['"JetBrains Mono"', 'monospace'],
          },
          colors: {
            primary: {
              DEFAULT: '#06b6d4',
              hover: '#0891b2',
              50: '#ecfeff',
              100: '#cffafe',
              200: '#a5f3fc',
              300: '#67e8f9',
              400: '#22d3ee',
              500: '#06b6d4',
              600: '#0891b2',
              700: '#0e7490',
              800: '#155e75',
              900: '#164e63',
            },
            slate: {
              950: '#030712',
            }
          }
        }
      }
    }
  </script>
  <style>
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    pre code {
      font-family: 'JetBrains Mono', monospace;
    }
    .custom-scrollbar::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    .custom-scrollbar::-webkit-scrollbar-track {
      background: transparent;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb {
      background: rgba(156, 163, 175, 0.2);
      border-radius: 4px;
    }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover {
      background: rgba(156, 163, 175, 0.4);
    }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen antialiased selection:bg-cyan-500/30 selection:text-cyan-300">

  <!-- Floating Glow FX -->
  <div class="fixed top-0 left-1/4 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none -z-10"></div>
  <div class="fixed bottom-0 right-1/4 w-[400px] h-[400px] bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none -z-10"></div>

  <!-- Shell Wrapper -->
  <div class="flex">
    
    <!-- Sidebar Navigation -->
    <aside class="w-80 h-screen sticky top-0 border-r border-slate-800/60 bg-slate-950/80 backdrop-blur-xl p-6 flex flex-col justify-between hidden lg:flex">
      <div class="space-y-8 overflow-y-auto custom-scrollbar flex-1 pr-2">
        <!-- Logo -->
        <div class="flex items-center gap-3">
          <div class="h-10 w-10 rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <span class="font-black text-lg text-slate-950">603</span>
          </div>
          <div>
            <h1 class="font-extrabold text-sm tracking-wider uppercase">603 ERP API</h1>
            <p class="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">v1.0.0 Documentation</p>
          </div>
        </div>

        <!-- Navigation Menu -->
        <nav class="space-y-6">
          <div class="space-y-2">
            <h2 class="text-[10px] font-black tracking-widest text-slate-500 uppercase">Getting Started</h2>
            <ul class="space-y-1">
              <li><a href="#overview" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all">Overview</a></li>
              <li><a href="#authentication" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all">Authentication</a></li>
              <li><a href="#location-scoping" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all">Location Scoping</a></li>
              <li><a href="#pagination" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all">Pagination</a></li>
              <li><a href="#response-formats" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all">Response Envelope</a></li>
            </ul>
          </div>

          <div class="space-y-2">
            <h2 class="text-[10px] font-black tracking-widest text-slate-500 uppercase">Core Endpoints</h2>
            <ul class="space-y-1">
              <li><a href="#auth-verify" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Verify Key</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-extrabold uppercase">POST</span></a></li>
              <li><a href="#users" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Users</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#attendance" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Attendance</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#tasks" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Tasks</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#clients" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Clients</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#invoices" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Invoices</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#payments" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Payments</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#leaves" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Leaves</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#approvals" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Approvals</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#locations" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Locations</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#whatsapp" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>WhatsApp</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 font-extrabold uppercase">API</span></a></li>
            </ul>
          </div>

          <div class="space-y-2">
            <h2 class="text-[10px] font-black tracking-widest text-slate-500 uppercase">Analytics Summary</h2>
            <ul class="space-y-1">
              <li><a href="#analytics-attendance" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Attendance Summary</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#analytics-tasks" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Task Completion</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#analytics-leaves" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Leave Summary</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#analytics-occupancy" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Occupancy Summary</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#analytics-heatmap" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Occupancy Heatmap</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
              <li><a href="#analytics-comparison" class="block py-1.5 px-3 rounded-lg text-xs font-semibold hover:bg-slate-900 text-slate-300 hover:text-white transition-all flex items-center justify-between"><span>Location Compare</span> <span class="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 font-extrabold uppercase">GET</span></a></li>
            </ul>
          </div>
        </nav>
      </div>

      <!-- Footer Info -->
      <div class="pt-6 border-t border-slate-800/60 text-slate-500 text-[10px] space-y-1">
        <p>© 2026 603 Coworking Space</p>
        <p>Built with Hono & Supabase</p>
      </div>
    </aside>

    <!-- Main Content Area -->
    <main class="flex-1 min-h-screen overflow-y-auto px-6 md:px-12 py-10 max-w-5xl">
      
      <!-- Top Action Bar -->
      <div class="flex items-center justify-between border-b border-slate-800/60 pb-6 mb-12">
        <div>
          <span class="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-400">Developer Portal</span>
          <h2 class="text-2xl font-black tracking-tight text-white mt-1">REST API Engine</h2>
        </div>
        <div class="flex items-center gap-4">
          <a href="/health" target="_blank" class="px-3.5 py-1.5 rounded-lg border border-slate-800 text-xs font-bold bg-slate-900/40 hover:bg-slate-900 text-slate-300 hover:text-white transition-all">Health Check</a>
          <div class="flex items-center gap-1.5 text-xs text-emerald-400 font-bold bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg">
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            System Live
          </div>
        </div>
      </div>

      <!-- Section: Overview -->
      <section id="overview" class="space-y-4 mb-16 scroll-mt-20">
        <h3 class="text-xl font-bold tracking-tight text-white">Overview</h3>
        <p class="text-sm text-slate-400 leading-relaxed">
          The 603 ERP REST API is a lightweight, low-latency API designed to integrate with external systems, scheduling platforms, and dashboard interfaces. It provides read access to user directory, attendance telemetry, tasks flow, invoices status, payments verifying, workflow approvals, and monthly metrics logs.
        </p>
        <div class="p-5 rounded-2xl border border-slate-800 bg-slate-900/30 backdrop-blur-md space-y-3">
          <h4 class="text-xs font-black uppercase tracking-wider text-cyan-400">Base URL</h4>
          <code class="text-xs font-mono bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800/60 block w-full text-slate-300">
            http://localhost:8787/api/v1
          </code>
        </div>
      </section>

      <!-- Section: Authentication -->
      <section id="authentication" class="space-y-4 mb-16 scroll-mt-20">
        <h3 class="text-xl font-bold tracking-tight text-white">Authentication</h3>
        <p class="text-sm text-slate-400 leading-relaxed">
          All endpoints under the <code>/api/v1</code> route are secured. Authenticate by including the <code>x-api-key</code> header with your request. Keys are stored as cryptographically hashed records using SHA-256 in the PostgreSQL layer.
        </p>

        <div class="grid md:grid-cols-2 gap-4">
          <div class="p-5 rounded-2xl border border-slate-800 bg-slate-900/30">
            <h4 class="text-xs font-black uppercase tracking-wider text-cyan-400 mb-2">Request Header</h4>
            <code class="text-xs font-mono block bg-slate-950 p-3 rounded-lg border border-slate-800">
              x-api-key: erp_live_xxxxxxxxxxxxxxxxxxxxxxxx
            </code>
          </div>
          <div class="p-5 rounded-2xl border border-slate-800 bg-slate-900/30">
            <h4 class="text-xs font-black uppercase tracking-wider text-cyan-400 mb-2">Generate a key (SQL)</h4>
            <code class="text-[10px] font-mono block bg-slate-950 p-3 rounded-lg border border-slate-800 text-slate-300 overflow-x-auto">
              SELECT * FROM generate_api_key('Client-App', ARRAY['read:users'], 'creator-uuid');
            </code>
          </div>
        </div>
      </section>

      <!-- Section: Location Scoping -->
      <section id="location-scoping" class="space-y-4 mb-16 scroll-mt-20">
        <h3 class="text-xl font-bold tracking-tight text-white">Location Scoping</h3>
        <div class="bg-cyan-950/20 border border-cyan-500/20 p-5 rounded-2xl space-y-3">
          <div class="flex items-center gap-2.5">
            <svg class="h-5 w-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
            </svg>
            <h4 class="text-xs font-black uppercase tracking-wider text-cyan-400">Strict Hub Isolation</h4>
          </div>
          <p class="text-sm text-slate-300 leading-relaxed">
            API keys are configured with a binding to a specific <code>location_id</code>. If set, the middleware automatically injects this filter constraint on every query. This ensures strict isolation, preventing a client at Hub A from reading resources at Hub B. Keys configured with a <code>null</code> location id have global root access across all hubs.
          </p>
        </div>
      </section>

      <!-- Section: Pagination -->
      <section id="pagination" class="space-y-4 mb-16 scroll-mt-20">
        <h3 class="text-xl font-bold tracking-tight text-white">Pagination</h3>
        <p class="text-sm text-slate-400 leading-relaxed">
          All endpoints returning lists support pagination via standard query parameters.
        </p>
        <div class="p-5 rounded-2xl border border-slate-800 bg-slate-900/30 space-y-3">
          <ul class="space-y-2 text-xs">
            <li class="flex items-start gap-4"><span class="font-mono text-cyan-400 w-24">page</span> <span class="text-slate-400">Page number to return (defaults to <code>1</code>).</span></li>
            <li class="flex items-start gap-4"><span class="font-mono text-cyan-400 w-24">per_page</span> <span class="text-slate-400">Number of results per page (defaults to <code>20</code>, maximum <code>100</code>).</span></li>
          </ul>
        </div>
      </section>

      <!-- Section: Response Envelope -->
      <section id="response-formats" class="space-y-4 mb-16 scroll-mt-20">
        <h3 class="text-xl font-bold tracking-tight text-white">Standard Response Envelope</h3>
        <p class="text-sm text-slate-400 leading-relaxed">
          Every API endpoint yields a standard JSON wrapper envelope.
        </p>
        <div class="grid md:grid-cols-2 gap-4">
          <div class="space-y-2">
            <h4 class="text-xs font-bold text-slate-400">Success Wrapper Envelope</h4>
            <pre class="bg-slate-950 p-4 rounded-xl border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto"><code>{
  "success": true,
  "data": [...],
  "meta": {
    "total": 128,
    "page": 1,
    "per_page": 20,
    "location_id": "848e02d8-..."
  },
  "error": null
}</code></pre>
          </div>
          <div class="space-y-2">
            <h4 class="text-xs font-bold text-slate-400">Error Wrapper Envelope</h4>
            <pre class="bg-slate-950 p-4 rounded-xl border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto"><code>{
  "success": false,
  "data": null,
  "error": "Insufficient scope. Required: read:users"
}</code></pre>
          </div>
        </div>
      </section>

      <!-- Divider -->
      <hr class="border-slate-800/60 my-16">

      <!-- Section: Core Endpoints -->
      <div class="space-y-16">
        <h2 class="text-2xl font-black tracking-tight text-white">Endpoint Reference</h2>

        <!-- Endpoint: POST /auth/verify -->
        <div id="auth-verify" class="space-y-4 border-l-2 border-emerald-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 font-extrabold text-[10px] tracking-wider uppercase">POST</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/auth/verify</code>
            <span class="text-xs text-slate-500 font-semibold">— Verify api key scopes & properties</span>
          </div>
          <p class="text-xs text-slate-400 leading-relaxed">
            Checks validity of the current header key and details the active scopes, labels, and bounding location. Does not require specific scopes to check key credentials.
          </p>
          <div class="bg-slate-900/20 rounded-xl border border-slate-800 p-4">
            <h5 class="text-xs font-bold text-slate-300 mb-2">Example Response Payload</h5>
            <pre class="text-[10px] font-mono bg-slate-950 p-3 rounded-lg border border-slate-900 text-slate-300 overflow-x-auto"><code>{
  "success": true,
  "data": {
    "key_id": "550e8400-e29b-41d4-a716-446655440000",
    "label": "CRM Connector Client",
    "scopes": ["read:users", "read:attendance"],
    "location_id": "7b8e5c8e-a2b1-4045-8fe3-441857945d8b"
  },
  "error": null
}</code></pre>
          </div>
        </div>

        <!-- Endpoint: GET /users -->
        <div id="users" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/users</code>
            <span class="text-xs text-slate-500 font-semibold">— Fetch employees list</span>
          </div>
          <p class="text-xs text-slate-400">
            Returns professional accounts. Filters output to location bounds.
          </p>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:users</code>
          </div>
          <div class="text-xs space-y-2">
            <p class="font-bold text-slate-300">Optional Filters:</p>
            <ul class="list-disc list-inside text-slate-400 space-y-1 pl-2">
              <li><code>role</code>: Filter users by dashboard role (e.g. <code>employee</code>, <code>manager</code>)</li>
              <li><code>is_active</code>: Filter active status (<code>true</code>, <code>false</code>)</li>
            </ul>
          </div>
        </div>

        <!-- Endpoint: GET /attendance -->
        <div id="attendance" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/attendance</code>
            <span class="text-xs text-slate-500 font-semibold">— Retrieve check-in telemetry</span>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:attendance</code>
          </div>
          <div class="text-xs space-y-2">
            <p class="font-bold text-slate-300">Optional Filters:</p>
            <ul class="list-disc list-inside text-slate-400 space-y-1 pl-2">
              <li><code>user_id</code>: Filter logs to specific user</li>
              <li><code>date</code>: Day pattern string (<code>YYYY-MM-DD</code>)</li>
              <li><code>status</code>: Telemetry evaluation (e.g. <code>present</code>, <code>late</code>, <code>absent</code>)</li>
            </ul>
          </div>
        </div>

        <!-- Endpoint: GET /tasks -->
        <div id="tasks" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/tasks</code>
            <span class="text-xs text-slate-500 font-semibold">— Fetch tasks queue</span>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:tasks</code>
          </div>
          <div class="text-xs space-y-2">
            <p class="font-bold text-slate-300">Optional Filters:</p>
            <ul class="list-disc list-inside text-slate-400 space-y-1 pl-2">
              <li><code>assigned_to</code>: Filter by assigned user uuid</li>
              <li><code>status</code>: Task state (<code>pending</code>, <code>in_progress</code>, <code>completed</code>)</li>
              <li><code>priority</code>: Priority level (<code>low</code>, <code>medium</code>, <code>high</code>, <code>critical</code>)</li>
            </ul>
          </div>
        </div>

        <!-- Endpoint: GET /clients -->
        <div id="clients" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/clients</code>
            <span class="text-xs text-slate-500 font-semibold">— Fetch corporate client accounts</span>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:clients</code>
          </div>
        </div>

        <!-- Endpoint: GET /clients/:id/invoices -->
        <div id="invoices" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/clients/:id/invoices</code>
            <span class="text-xs text-slate-500 font-semibold">— Fetch invoices for a client</span>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:clients</code>
          </div>
          <div class="text-xs space-y-2">
            <p class="font-bold text-slate-300">Optional Filters:</p>
            <ul class="list-disc list-inside text-slate-400 space-y-1 pl-2">
              <li><code>status</code>: Invoice state (<code>pending</code>, <code>paid</code>, <code>overdue</code>)</li>
            </ul>
          </div>
        </div>

        <!-- Endpoint: GET /payments -->
        <div id="payments" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/payments</code>
            <span class="text-xs text-slate-500 font-semibold">— Fetch payment transaction records</span>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:payments</code>
          </div>
        </div>

        <!-- Endpoint: GET /leaves -->
        <div id="leaves" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/leaves</code>
            <span class="text-xs text-slate-500 font-semibold">— Fetch time-off requests logs</span>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:leaves</code>
          </div>
          <div class="text-xs space-y-2">
            <p class="font-bold text-slate-300">Optional Filters:</p>
            <ul class="list-disc list-inside text-slate-400 space-y-1 pl-2">
              <li><code>user_id</code>: Time-off requests creator</li>
              <li><code>status</code>: Leave states (<code>pending</code>, <code>approved</code>, <code>rejected</code>)</li>
            </ul>
          </div>
        </div>

        <!-- Endpoint: GET /approvals -->
        <div id="approvals" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/approvals</code>
            <span class="text-xs text-slate-500 font-semibold">— Fetch active workflows and approvals</span>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:approvals</code>
          </div>
          <div class="text-xs space-y-2">
            <p class="font-bold text-slate-300">Optional Filters:</p>
            <ul class="list-disc list-inside text-slate-400 space-y-1 pl-2">
              <li><code>workflow_type</code>: Type (e.g. <code>expense</code>, <code>purchase</code>, <code>leave</code>)</li>
              <li><code>status</code>: Workflow state (<code>pending</code>, <code>approved</code>, <code>rejected</code>)</li>
            </ul>
          </div>
        </div>

        <!-- Endpoint: GET /locations -->
        <div id="locations" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/locations</code>
            <span class="text-xs text-slate-500 font-semibold">— Fetch locations list</span>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:locations</code>
          </div>
          <div class="text-xs space-y-2 mt-2">
            <p class="font-bold text-slate-300">Sub-endpoints:</p>
            <ul class="list-disc list-inside text-slate-400 space-y-1 pl-2">
              <li><code>/api/v1/locations/:id</code>: Detail & Live Occupancy</li>
              <li><code>/api/v1/locations/:id/occupancy</code>: Historical Occupancy Logs (Scope: <code>read:occupancy</code>)</li>
              <li><code>/api/v1/locations/:id/employees</code>: Employees assigned here</li>
              <li><code>/api/v1/locations/:id/attendance</code>: Local attendance logs</li>
            </ul>
          </div>
        </div>

        <!-- Endpoint: POST /whatsapp -->
        <div id="whatsapp" class="space-y-4 border-l-2 border-indigo-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-indigo-500/10 text-indigo-400 font-extrabold text-[10px] tracking-wider uppercase">MULTI</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/whatsapp</code>
            <span class="text-xs text-slate-500 font-semibold">— WhatsApp Integration</span>
          </div>
          <p class="text-xs text-slate-400">
            Provides webhook handlers for Meta Graph API and admin utility endpoints for messaging.
          </p>
          <div class="text-xs space-y-2">
            <p class="font-bold text-slate-300">Endpoints:</p>
            <ul class="list-disc list-inside text-slate-400 space-y-1 pl-2">
              <li><code>GET|POST /webhook</code>: Public Meta Webhook (No Auth)</li>
              <li><code>GET /logs</code>: Message history (Scope: <code>read:whatsapp_logs</code>)</li>
              <li><code>POST /send-test</code>: Send text message (Scope: <code>write:whatsapp</code>)</li>
              <li><code>POST /opt-in</code>: Opt-in a user (Scope: <code>write:users</code>)</li>
            </ul>
          </div>
        </div>

        <!-- Divider -->
        <hr class="border-slate-800/60 my-16">

        <!-- Analytics Endpoints Section -->
        <h2 class="text-2xl font-black tracking-tight text-white">Analytics Reference</h2>

        <!-- Endpoint: GET /analytics/attendance-summary -->
        <div id="analytics-attendance" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/analytics/attendance-summary</code>
          </div>
          <p class="text-xs text-slate-400">
            Yields aggregated monthly stats: total logs, unique check-ins count, session length avg hours, and daily evaluation status breakdown.
          </p>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:analytics</code>
          </div>
          <div class="text-xs space-y-2">
            <p class="font-bold text-slate-300">Parameters:</p>
            <ul class="list-disc list-inside text-slate-400 space-y-1 pl-2">
              <li><code>month</code>: Year-Month code (defaults to current e.g. <code>2026-05</code>)</li>
              <li><code>location_id</code>: Limit count to hub bounds (overridden if api key is scoped to a hub)</li>
            </ul>
          </div>
        </div>

        <!-- Endpoint: GET /analytics/task-completion -->
        <div id="analytics-tasks" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/analytics/task-completion</code>
          </div>
          <p class="text-xs text-slate-400">
            Yields complete completion performance rate logs: total task list size, completed percent rate, state lists count, priority lists count.
          </p>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:analytics</code>
          </div>
        </div>

        <!-- Endpoint: GET /analytics/leave-summary -->
        <div id="analytics-leaves" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/analytics/leave-summary</code>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:analytics</code>
          </div>
        </div>

        <!-- Endpoint: GET /analytics/occupancy-summary -->
        <div id="analytics-occupancy" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/analytics/occupancy-summary</code>
          </div>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:analytics</code>
          </div>
        </div>

        <!-- Endpoint: GET /analytics/occupancy-heatmap -->
        <div id="analytics-heatmap" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/analytics/occupancy-heatmap</code>
          </div>
          <p class="text-xs text-slate-400">
            Yields hourly occupancy averages grouped by day of week for UI heatmaps.
          </p>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:analytics</code>
          </div>
        </div>

        <!-- Endpoint: GET /analytics/location-comparison -->
        <div id="analytics-comparison" class="space-y-4 border-l-2 border-cyan-500/60 pl-6 scroll-mt-20">
          <div class="flex items-center gap-3 flex-wrap">
            <span class="px-2 py-1 rounded bg-cyan-500/10 text-cyan-400 font-extrabold text-[10px] tracking-wider uppercase">GET</span>
            <code class="text-sm font-mono text-slate-200">/api/v1/analytics/location-comparison</code>
          </div>
          <p class="text-xs text-slate-400">
            Side-by-side comparison of active locations including average occupancy, peak occupancy, check-ins, and assigned employees.
          </p>
          <div class="text-xs space-y-1">
            <p class="font-bold text-slate-300">Required Scope:</p>
            <code class="text-[11px] font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded">read:analytics</code>
          </div>
        </div>

      </div>

      <!-- Divider -->
      <hr class="border-slate-800/60 my-16">

      <!-- Testing SDK Code -->
      <section class="space-y-4 mb-12">
        <h3 class="text-xl font-bold tracking-tight text-white">JavaScript Test Utility</h3>
        <p class="text-sm text-slate-400 leading-relaxed">
          Here is a copyable script to test your Hono REST API backend. Save as <code>test-api.mjs</code> and run using Node:
        </p>
        <pre class="bg-slate-950 p-5 rounded-2xl border border-slate-800 text-xs font-mono text-slate-300 overflow-x-auto relative group">
<code class="language-js">const key = "erp_live_xxxxxxxxxxxxxxxxxxxxxxxx";

async function query(endpoint) {
  const res = await fetch(\`http://localhost:8787/api/v1\${endpoint}\`, {
    headers: { "x-api-key": key }
  });
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
}

// Execute query verify test
query("/auth/verify");</code></pre>
      </section>

    </main>
  </div>

</body>
</html>`;

  return c.html(html);
});

export default docs;
