import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars
const envContent = fs.readFileSync(path.join(__dirname, '.env'), 'utf8');
const env = {};
envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) env[match[1].trim()] = match[2].trim();
});

const SUPABASE_URL = env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error("Missing Supabase credentials in .env");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function main() {
  console.log("Fetching a user ID...");
  const { data: users, error: userErr } = await supabase.from('users').select('id').limit(1);
  
  if (userErr || !users || users.length === 0) {
    console.error("No users found in database to attach API key to.", userErr);
    // Create a dummy user
    const { data: newUser, error: createErr } = await supabase.from('users').insert({
      email: 'test' + Date.now() + '@example.com',
      full_name: 'Test Admin',
      role: 'admin',
      is_active: true
    }).select('id').single();
    
    if (createErr) {
      console.error("Failed to create dummy user", createErr);
      process.exit(1);
    }
    users.push(newUser);
  }

  const userId = users[0].id;
  console.log("Using user ID:", userId);

  // Generate a random raw key
  const rawKey = 'erp_live_test_' + crypto.randomBytes(24).toString('hex');
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');

  console.log("Inserting test API key...");
  const { data: keyData, error: keyErr } = await supabase.from('api_keys').insert({
    key_hash: keyHash,
    label: 'Local Test Key',
    scopes: ['read:analytics', 'read:locations', 'read:occupancy'],
    created_by: userId,
    is_active: true
  }).select('id').single();

  if (keyErr) {
    // If it fails due to RLS or something (though service key ignores RLS)
    console.error("Failed to insert API key", keyErr);
    process.exit(1);
  }

  console.log("API Key created successfully:", rawKey);

  // Create dashboard.html
  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Analytics Dashboard Test</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-900 text-white p-8 font-sans">
  <div class="max-w-6xl mx-auto space-y-8">
    <h1 class="text-3xl font-bold text-cyan-400">Live Analytics Test Dashboard</h1>
    
    <div class="flex gap-4 mb-8">
      <button onclick="fetchData('/api/v1/analytics/occupancy-summary', 'summary')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg">Test Occupancy Summary</button>
      <button onclick="fetchData('/api/v1/analytics/occupancy-heatmap', 'heatmap')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg">Test Occupancy Heatmap</button>
      <button onclick="fetchData('/api/v1/analytics/location-comparison', 'comparison')" class="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg">Test Location Comparison</button>
    </div>

    <div class="grid grid-cols-1 gap-6">
      <div class="bg-slate-800 p-6 rounded-xl border border-slate-700">
        <h2 class="text-xl font-bold mb-4 text-emerald-400">Response Data</h2>
        <pre id="output" class="text-xs font-mono bg-slate-950 p-4 rounded-lg overflow-x-auto min-h-[300px] text-gray-300">Click a button above to test an endpoint...</pre>
      </div>
    </div>
  </div>

  <script>
    const API_KEY = "${rawKey}";
    const BASE_URL = "http://localhost:8787";

    async function fetchData(endpoint, type) {
      const output = document.getElementById('output');
      output.innerText = 'Loading ' + endpoint + '...';
      
      try {
        const response = await fetch(BASE_URL + endpoint, {
          headers: {
            'x-api-key': API_KEY
          }
        });
        
        const data = await response.json();
        output.innerText = JSON.stringify(data, null, 2);
      } catch (err) {
        output.innerText = 'Error: ' + err.message;
      }
    }
    
    // Automatically click the first button
    setTimeout(() => {
      fetchData('/api/v1/analytics/occupancy-summary', 'summary');
    }, 500);
  </script>
</body>
</html>`;

  const dashboardPath = path.join(__dirname, 'dashboard.html');
  fs.writeFileSync(dashboardPath, htmlContent);
  console.log("Created test dashboard at:", dashboardPath);
  console.log("You can now start the server and open the dashboard!");
}

main();
