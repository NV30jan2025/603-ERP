# 603 ERP: Complete Production Deployment Guide

This guide provides detailed, step-by-step instructions for deploying **all components** of the 603 ERP extension to production: 
1. **Supabase** (Database Migrations & Scheduled Edge Functions)
2. **Vercel** (Hono API Backend - located in `/api`)
3. **Vercel** (React Vite SPA Frontend - located in the root directory)

---

## PART 1: Supabase Deployment

First, apply the database schema changes and deploy background tasks so the frontend and backend have data storage and automation.

### Step 1.1: Apply Database Migrations
You need to apply the SQL files to your production Supabase database.

1. Go to your [Supabase Dashboard](https://app.supabase.com/) and select your project.
2. Navigate to the **SQL Editor** on the left menu.
3. Open `api/migrations/003_whatsapp_and_occupancy.sql` on your computer, copy its contents, paste it into a new query window in Supabase, and click **Run**.
4. Open `api/migrations/004_pg_cron.sql` on your computer.
   - **Important:** Before running this file, replace the `[PROJECT_REF]` and `[ANON_KEY]` placeholders with your actual Supabase Project Reference ID and anon-key (found in Project Settings > API).
   - Paste the updated SQL into a new query window and click **Run**.

### Step 1.2: Install Supabase CLI
To deploy the Edge Functions, you need the Supabase CLI:

```bash
npm install -g supabase
```

Log in to the CLI:
```bash
supabase login
```
*(Paste the access token generated from your Supabase dashboard).*

### Step 1.3: Link Local Project to Supabase
Run the following from the project root (`d:\codes3\sites\603-ERP`):
```bash
cd d:\codes3\sites\603-ERP
supabase link --project-ref YOUR_PROJECT_REF_ID
```

### Step 1.4: Set Supabase Edge Function Secrets
Set the credentials for WhatsApp notifications:
```bash
supabase secrets set WHATSAPP_PHONE_NUMBER_ID="your_phone_id"
supabase secrets set WHATSAPP_ACCESS_TOKEN="your_access_token"
```

### Step 1.5: Deploy the Edge Functions
Push the four background cron-job functions to production:
```bash
supabase functions deploy daily-digest
supabase functions deploy missed-checkout
supabase functions deploy weekly-report
supabase functions deploy occupancy-snapshot
```

---

## PART 2: Vercel Deployment (Hono API Backend)

Now, deploy the Hono.js API serverless backend.

### Step 2.1: Install Vercel Adapter
Navigate to the `api` folder and install the Hono Vercel adapter:
```bash
cd d:\codes3\sites\603-ERP\api
npm install @hono/vercel
```

### Step 2.2: Add Vercel Configuration
Ensure the following files are present:

1. **`api/src/vercel.ts`**:
   ```typescript
   import { handle } from '@hono/vercel'
   import app from './index.js'
   
   export const config = { runtime: 'edge' }
   export default handle(app)
   ```

2. **`api/vercel.json`**:
   ```json
   {
     "version": 2,
     "buildCommand": "npx tsc",
     "outputDirectory": "dist",
     "rewrites": [
       { "source": "/(.*)", "destination": "/api/vercel" }
     ],
     "functions": {
       "api/vercel.ts": { "memory": 1024, "maxDuration": 30 }
     }
   }
   ```

3. **Check `api/src/index.ts`** to ensure it exports `app` and only starts the local server in non-production environments:
   ```typescript
   if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
     try {
       const { serve } = await import("@hono/node-server");
       serve({ fetch: app.fetch, port }, (info) => {
         console.log(`\n🚀 603 ERP API running on http://localhost:${info.port}`);
       });
     } catch {
       // Ignore
     }
   }
   export default app;
   ```

### Step 2.3: Configure Vercel Dashboard for Backend
1. Go to the [Vercel Dashboard](https://vercel.com).
2. Create or open the API project. Go to **Settings > Environment Variables**.
3. Add the following keys (matching your local environment):
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_KEY`
   - `SUPABASE_ANON_KEY`
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_BUSINESS_ACCOUNT_ID`
   - `WHATSAPP_ACCESS_TOKEN`
   - `WHATSAPP_WEBHOOK_VERIFY_TOKEN` (Use a secure random string)

### Step 2.4: Deploy Backend API
Deploy from the `api` directory:
```bash
cd d:\codes3\sites\603-ERP\api
vercel --prod
```
- Setup and deploy? **Y**
- Link to existing project? **N** (or **Y** if linked)
- Project Name: **603-erp-api**
- Directory: **Press Enter (default)**
- Override settings? **N**

*Save the output URL (e.g. `https://603-erp-api.vercel.app`).*

---

## PART 3: Vercel Deployment (React Vite SPA Frontend)

Now, deploy the client application from the root directory.

### Step 3.1: Verify Root Configuration
Ensure `vercel.json` exists in the root (`d:\codes3\sites\603-ERP\vercel.json`):
```json
{
  "version": 2,
  "cleanUrls": true,
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```
*(This prevents 404s when users refresh routes like `/dashboard/attendance`).*


### Step 3.2: Configure Vercel Dashboard for Frontend
1. Open the [Vercel Dashboard](https://vercel.com).
2. Create a new project pointing to the root directory.
3. Under **Build & Development Settings**, configure:
   - Framework Preset: **Vite**
   - Build Command: **pnpm run build** or **npm run build**
   - Output Directory: **dist**
4. Under **Settings > Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL` or `VITE_NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `VITE_NEXT_PUBLIC_SUPABASE_ANON_KEY`

### Step 3.3: Deploy Frontend Client
Deploy from the root directory:
```bash
cd d:\codes3\sites\603-ERP
vercel --prod
```
- Setup and deploy? **Y**
- Link to existing project? **N** (or **Y** if linked)
- Project Name: **603-erp-portal**
- Directory: **Press Enter (default)**
- Override settings? **N**

*Save the output URL (e.g. `https://603-erp-portal.vercel.app`).*

---

## PART 4: Post-Deployment Integration

### Step 4.1: Meta WhatsApp Webhook Setup
1. Copy your live API URL (e.g., `https://603-erp-api.vercel.app`).
2. Go to **Meta Developer Console > WhatsApp > Configuration**.
3. Edit Webhook:
   - Callback URL: `https://603-erp-api.vercel.app/api/v1/whatsapp/webhook`
   - Verify Token: The `WHATSAPP_WEBHOOK_VERIFY_TOKEN` you set in Vercel.
4. Under Webhook Fields, subscribe to `messages`.

### Step 4.2: Verify Setup
1. Open `https://603-erp-portal.vercel.app` in your browser.
2. Perform a check-in. The GPS and network IP geolocation check will prompt for browser location permissions, verify your coordinates, and securely log presence.
3. Check the WhatsApp business number to ensure receipt of templates and session responses.
