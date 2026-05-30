import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE env vars");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Frontend-to-DB action mapping (matches system.ts mapActionToDb)
const actionToDb = {
  "read": "view",
  "update": "edit",
  "view": "view",
  "edit": "edit",
  "self": "view",
  "analytics": "view",
  "access": "view",
  "view_history": "view",
  "execute_actions": "create",
  "admin": "view",
  "pin": "edit",
  "resolve": "edit",
  "finalize": "approve",
  "execute": "create",
};

function mapAction(action) {
  return actionToDb[action] || action;
}

// Complete static ROLE_PERMISSIONS (copied from src/types/index.ts)
const ROLE_PERMISSIONS = {
  main_admin: [
    "users:read", "users:create", "users:update", "users:delete",
    "locations:read", "locations:create", "locations:update", "locations:delete",
    "clients:read", "clients:create", "clients:update", "clients:delete",
    "employees:read", "employees:create", "employees:update", "employees:delete",
    "tasks:read", "tasks:view", "tasks:create", "tasks:update", "tasks:delete", "tasks:approve",
    "reports:read", "reports:create", "reports:update",
    "attendance:read", "attendance:create", "attendance:update",
    "audit:read", "settings:read", "settings:update", "dashboard:analytics",
    "assets:read", "assets:create", "assets:update", "assets:delete",
    "notifications:read", "notifications:update",
    "payments:read", "payments:view", "payments:create", "payments:update", "payments:edit", "payments:delete", "payments:approve", "payments:export",
    "invoices:read", "invoices:view", "invoices:create", "invoices:update", "invoices:edit", "invoices:delete", "invoices:export",
    "approvals:read", "approvals:view", "approvals:create", "approvals:approve", "approvals:assign",
    "leaves:read", "leaves:view", "leaves:create", "leaves:approve", "leaves:export",
    "hr:read", "hr:view", "hr:create", "hr:update", "hr:edit", "hr:delete", "hr:export",
    "departments:read", "departments:view", "departments:create", "departments:update", "departments:delete",
    "employee_profiles:read", "employee_profiles:view", "employee_profiles:create", "employee_profiles:update",
    "employee_documents:read", "employee_documents:view", "employee_documents:create", "employee_documents:update", "employee_documents:approve",
    "attendance:view", "attendance:approve", "attendance:export", "attendance:assign",
    "security:read", "security:export",
    "communications:read", "communications:view", "communications:create", "communications:update", "communications:delete", "communications:pin",
    "escalations:read", "escalations:view", "escalations:create", "escalations:update", "escalations:resolve",
    "payroll:read", "payroll:view", "payroll:create", "payroll:update", "payroll:approve", "payroll:export",
    "performance:read", "performance:view", "performance:create", "performance:update", "performance:finalize",
    "analytics:read", "analytics:view", "analytics:export",
    "leave_balances:read", "leave_balances:view", "leave_balances:create", "leave_balances:update",
    "whatsapp_logs:read", "whatsapp_logs:view",
    "leave_accrual:read", "leave_accrual:view", "leave_accrual:execute",
    "occupancy_forecast:read", "occupancy_forecast:view",
    "api_keys:read", "api_keys:create", "api_keys:delete",
    "yocc:read", "yocc:view", "yocc:create", "yocc:update", "yocc:delete",
  ],
  director: [
    "users:read", "users:create", "users:update",
    "locations:read", "locations:create", "locations:update",
    "clients:read", "clients:create", "clients:update",
    "employees:read", "employees:create", "employees:update",
    "tasks:read", "tasks:view", "tasks:create", "tasks:update", "tasks:delete", "tasks:approve",
    "reports:read", "reports:create", "reports:update",
    "attendance:read", "attendance:create", "attendance:update",
    "audit:read", "settings:read", "dashboard:analytics",
    "assets:read", "assets:create", "assets:update", "assets:delete",
    "notifications:read", "notifications:update",
    "payments:read", "payments:view", "payments:create", "payments:update", "payments:edit", "payments:approve", "payments:export",
    "invoices:read", "invoices:view", "invoices:create", "invoices:update", "invoices:export",
    "approvals:read", "approvals:view", "approvals:create", "approvals:approve", "approvals:assign",
    "leaves:read", "leaves:view", "leaves:approve", "leaves:export",
    "hr:read", "hr:view", "hr:create", "hr:update", "hr:edit", "hr:export",
    "departments:read", "departments:view", "departments:create", "departments:update",
    "employee_profiles:read", "employee_profiles:view", "employee_profiles:create", "employee_profiles:update",
    "employee_documents:read", "employee_documents:view", "employee_documents:create", "employee_documents:update", "employee_documents:approve",
    "attendance:view", "attendance:approve", "attendance:export", "attendance:assign",
    "security:read", "security:export",
    "communications:read", "communications:view", "communications:create", "communications:update", "communications:delete", "communications:pin",
    "escalations:read", "escalations:view", "escalations:create", "escalations:update", "escalations:resolve",
    "payroll:read", "payroll:view", "payroll:create", "payroll:update", "payroll:approve", "payroll:export",
    "performance:read", "performance:view", "performance:create", "performance:update", "performance:finalize",
    "analytics:read", "analytics:view", "analytics:export",
    "leave_balances:read", "leave_balances:view", "leave_balances:create", "leave_balances:update",
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions", "voice_assistant:admin",
    "whatsapp_logs:read", "whatsapp_logs:view",
    "leave_accrual:read", "leave_accrual:view", "leave_accrual:execute",
    "occupancy_forecast:read", "occupancy_forecast:view",
    "api_keys:read", "api_keys:create", "api_keys:delete",
  ],
  manager: [
    "users:read", "users:create", "users:update",
    "locations:read", "locations:create", "locations:update",
    "clients:read", "clients:create", "clients:update", "clients:delete",
    "employees:read", "employees:create", "employees:update",
    "tasks:read", "tasks:view", "tasks:create", "tasks:update", "tasks:delete", "tasks:approve",
    "reports:read",
    "attendance:read", "attendance:create", "attendance:update",
    "settings:read", "dashboard:analytics",
    "assets:read", "assets:create", "assets:update",
    "notifications:read", "notifications:update",
    "payments:read", "payments:view", "payments:create", "payments:update", "payments:edit", "payments:approve", "payments:export",
    "invoices:read", "invoices:view", "invoices:create", "invoices:update", "invoices:export",
    "approvals:read", "approvals:view", "approvals:create", "approvals:approve", "approvals:assign",
    "leaves:read", "leaves:view", "leaves:approve", "leaves:export",
    "hr:read", "hr:view", "hr:create", "hr:update", "hr:edit",
    "departments:read", "departments:view", "departments:create", "departments:update",
    "employee_profiles:read", "employee_profiles:view", "employee_profiles:create", "employee_profiles:update",
    "employee_documents:read", "employee_documents:view", "employee_documents:create", "employee_documents:update", "employee_documents:approve",
    "attendance:view", "attendance:approve", "attendance:export", "attendance:assign",
    "security:read",
    "communications:read", "communications:view", "communications:create", "communications:update", "communications:pin",
    "escalations:read", "escalations:view", "escalations:create", "escalations:update", "escalations:resolve",
    "payroll:read", "payroll:view", "payroll:create", "payroll:update", "payroll:approve", "payroll:export",
    "performance:read", "performance:view", "performance:create", "performance:update", "performance:finalize",
    "analytics:read", "analytics:view", "analytics:export",
    "leave_balances:read", "leave_balances:view", "leave_balances:create", "leave_balances:update",
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions", "voice_assistant:admin",
    "whatsapp_logs:read", "whatsapp_logs:view",
    "leave_accrual:read", "leave_accrual:view", "leave_accrual:execute",
  ],
  hr: [
    "locations:read",
    "employees:read", "employees:create", "employees:update",
    "attendance:read", "attendance:create", "attendance:update",
    "reports:read", "reports:create",
    "tasks:read", "tasks:view", "tasks:self", "tasks:create", "tasks:update", "tasks:approve",
    "users:read", "users:create", "users:update",
    "settings:read", "dashboard:analytics",
    "notifications:read", "notifications:update",
    "leaves:read", "leaves:view", "leaves:create", "leaves:approve",
    "hr:read", "hr:view", "hr:create", "hr:update", "hr:edit",
    "departments:read", "departments:view",
    "employee_profiles:read", "employee_profiles:view", "employee_profiles:create", "employee_profiles:update",
    "employee_documents:read", "employee_documents:view", "employee_documents:create", "employee_documents:update", "employee_documents:approve",
    "attendance:view", "attendance:approve", "attendance:export",
    "approvals:read", "approvals:view", "approvals:create", "approvals:approve",
    "communications:read", "communications:view", "communications:create", "communications:update",
    "escalations:read", "escalations:view", "escalations:create", "escalations:update", "escalations:resolve",
    "payroll:read", "payroll:view", "payroll:create", "payroll:update", "payroll:approve", "payroll:export",
    "performance:read", "performance:view", "performance:create", "performance:update", "performance:finalize",
    "analytics:read", "analytics:view",
    "leave_balances:read", "leave_balances:view", "leave_balances:create", "leave_balances:update",
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions",
    "whatsapp_logs:read", "whatsapp_logs:view",
    "leave_accrual:read", "leave_accrual:view", "leave_accrual:execute",
  ],
  community_manager: [
    "locations:read",
    "clients:read", "clients:create", "clients:update",
    "tasks:read", "tasks:view", "tasks:create", "tasks:update",
    "reports:read", "reports:create", "reports:update",
    "attendance:read", "attendance:create", "attendance:update",
    "dashboard:analytics", "settings:read",
    "assets:read", "assets:update",
    "notifications:read", "notifications:update",
    "payments:read", "payments:view",
    "invoices:read", "invoices:view",
    "leaves:read", "leaves:view", "leaves:create",
    "approvals:read", "approvals:view", "approvals:create",
    "employee_profiles:read", "employee_profiles:view",
    "employee_documents:read", "employee_documents:view",
    "communications:read", "communications:view", "communications:create",
    "escalations:read", "escalations:view",
    "analytics:read", "analytics:view",
    "leave_balances:read", "leave_balances:view",
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions",
  ],
  employee: [
    "tasks:read", "tasks:view", "tasks:create", "tasks:update", "tasks:self",
    "reports:read", "reports:create",
    "attendance:read", "attendance:create", "attendance:update",
    "locations:read", "settings:read", "dashboard:analytics",
    "notifications:read", "notifications:update",
    "leaves:read", "leaves:view", "leaves:create",
    "approvals:read", "approvals:view", "approvals:create",
    "employee_profiles:read", "employee_profiles:view",
    "employee_documents:read", "employee_documents:view", "employee_documents:create",
    "communications:read", "communications:view", "communications:create",
    "escalations:read", "escalations:view",
    "performance:read", "performance:view",
    "analytics:read", "analytics:view",
    "leave_balances:read", "leave_balances:view",
    "voice_assistant:access", "voice_assistant:view_history", "voice_assistant:execute_actions",
  ],
  client: [
    "settings:read", "notifications:read",
    "payments:read", "payments:view", "payments:create",
    "invoices:read", "invoices:view",
    "communications:read", "communications:view",
  ],
};

// Valid DB actions per the check constraint
const VALID_DB_ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'assign', 'export'];

async function run() {
  console.log("=== Comprehensive RBAC Seed Script ===\n");

  // Step 1: Collect all unique module:dbAction pairs
  const allModuleActions = new Set();
  for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) {
    for (const perm of perms) {
      const [module, action] = perm.split(':');
      const dbAction = mapAction(action);
      if (VALID_DB_ACTIONS.includes(dbAction)) {
        allModuleActions.add(`${module}:${dbAction}`);
      }
    }
  }

  console.log(`Unique module:action pairs to seed: ${allModuleActions.size}`);

  // Step 2: Ensure all permissions exist in the permissions table
  const permissionIdMap = {};
  
  // Fetch existing permissions
  const { data: existing, error: fetchErr } = await supabase
    .from('permissions')
    .select('id, module, action');

  if (fetchErr) {
    console.error("Failed to fetch existing permissions:", fetchErr);
    return;
  }

  for (const p of existing) {
    permissionIdMap[`${p.module}:${p.action}`] = p.id;
  }

  console.log(`Existing permissions in DB: ${existing.length}`);

  // Insert missing permissions
  let insertedPerms = 0;
  for (const key of allModuleActions) {
    if (!permissionIdMap[key]) {
      const [module, action] = key.split(':');
      const { data: newPerm, error: insertErr } = await supabase
        .from('permissions')
        .insert({
          module,
          action,
          description: `Seeded for module ${module}`,
          is_active: true,
        })
        .select('id')
        .single();

      if (insertErr) {
        if (insertErr.code === '23505') {
          // Already exists (race condition), fetch it
          const { data: existingP } = await supabase
            .from('permissions')
            .select('id')
            .eq('module', module)
            .eq('action', action)
            .single();
          if (existingP) {
            permissionIdMap[key] = existingP.id;
          }
        } else {
          console.error(`  ✗ Failed to insert permission ${key}:`, insertErr.message);
        }
      } else {
        permissionIdMap[key] = newPerm.id;
        insertedPerms++;
      }
    }
  }
  console.log(`Newly inserted permissions: ${insertedPerms}`);

  // Step 3: Build role_permissions mappings
  const roleMappings = [];
  for (const [role, perms] of Object.entries(ROLE_PERMISSIONS)) {
    const seenDbKeys = new Set();
    for (const perm of perms) {
      const [module, action] = perm.split(':');
      const dbAction = mapAction(action);
      const dbKey = `${module}:${dbAction}`;
      
      if (seenDbKeys.has(dbKey)) continue; // Deduplicate
      seenDbKeys.add(dbKey);

      const permId = permissionIdMap[dbKey];
      if (!permId) {
        // Skip if the DB action is not valid
        if (!VALID_DB_ACTIONS.includes(dbAction)) continue;
        console.warn(`  ⚠ No permission ID found for ${dbKey}`);
        continue;
      }

      roleMappings.push({
        role,
        permission_id: permId,
      });
    }
  }

  console.log(`Total role_permission mappings to upsert: ${roleMappings.length}`);

  // Step 4: Upsert role_permissions in batches of 50
  let insertedMappings = 0;
  let skippedMappings = 0;
  const batchSize = 50;

  for (let i = 0; i < roleMappings.length; i += batchSize) {
    const batch = roleMappings.slice(i, i + batchSize);
    const { error: batchErr, data: batchData } = await supabase
      .from('role_permissions')
      .upsert(batch, { onConflict: 'role,permission_id', ignoreDuplicates: true })
      .select('id');

    if (batchErr) {
      // Try individual inserts on batch failure
      for (const mapping of batch) {
        const { error: singleErr } = await supabase
          .from('role_permissions')
          .insert(mapping);
        if (singleErr) {
          if (singleErr.code === '23505') {
            skippedMappings++;
          } else {
            console.error(`  ✗ Insert failed for ${mapping.role}:`, singleErr.message);
          }
        } else {
          insertedMappings++;
        }
      }
    } else {
      insertedMappings += batch.length;
    }
  }

  console.log(`\nResults:`);
  console.log(`  Inserted mappings: ${insertedMappings}`);
  console.log(`  Skipped (already exist): ${skippedMappings}`);

  // Step 5: Verify counts per role
  console.log("\n=== Verification ===");
  for (const role of Object.keys(ROLE_PERMISSIONS)) {
    const { count } = await supabase
      .from('role_permissions')
      .select('*', { count: 'exact', head: true })
      .eq('role', role);
    console.log(`  ${role}: ${count} DB mappings (static has ${new Set(ROLE_PERMISSIONS[role].map(p => { const [m,a] = p.split(':'); return `${m}:${mapAction(a)}`; })).size} unique)`);
  }

  // Step 6: Spot-check critical modules
  console.log("\n=== Spot Check: yocc, payroll, performance ===");
  const { data: spotCheck } = await supabase
    .from('role_permissions')
    .select('role, permission:permissions(module, action)')
    .in('permission_id', Object.entries(permissionIdMap)
      .filter(([k]) => k.startsWith('yocc:') || k.startsWith('payroll:') || k.startsWith('performance:'))
      .map(([, v]) => v)
    );

  if (spotCheck) {
    for (const m of spotCheck) {
      console.log(`  ${m.role} → ${m.permission.module}:${m.permission.action}`);
    }
  }

  console.log("\n✓ Seed complete.");
}

run().catch(e => console.error("Fatal error:", e));
