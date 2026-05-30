// ====================================================
// Workved Spaces AI Operations Client — Vite SPA Edition
// All functions run in the browser; calls Google Gemini
// API directly (supports CORS).
// ====================================================

// ========================================================
// Phase 3 AI Intelligent Operations Client
// ========================================================

import { createAdminClient } from "@/lib/supabase/admin";

// ---- Gemini API Helper ----
const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

function getGeminiApiKey(): string {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("AI API key is not configured. Add VITE_GEMINI_API_KEY to .env.local.");
  }
  return apiKey;
}

interface GeminiMessage {
  role: "user" | "model";
  parts: { text: string }[];
}

/**
 * Call Google Gemini API (generateContent) with an OpenAI-style messages array.
 * Converts system + user/assistant messages into Gemini's native format.
 */
async function callGemini(
  messages: { role: "system" | "user" | "assistant"; content: string }[],
  temperature: number = 0.3,
  model: string = "gemini-2.5-flash"
): Promise<string> {
  const apiKey = getGeminiApiKey();

  // Extract system instruction (first system message, if any)
  const systemMessage = messages.find((m) => m.role === "system");
  const chatMessages = messages.filter((m) => m.role !== "system");

  // Convert to Gemini format
  const geminiContents: GeminiMessage[] = chatMessages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const requestBody: any = {
    contents: geminiContents,
    generationConfig: {
      temperature,
      maxOutputTokens: 4096,
    },
  };

  // Add system instruction if present
  if (systemMessage) {
    requestBody.systemInstruction = {
      parts: [{ text: systemMessage.content }],
    };
  }

  const response = await fetch(
    `${GEMINI_API_BASE}/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[AI] Gemini API error response:", errorText);
    if (response.status === 429) {
      throw new Error("AI quota exceeded. Please wait a few minutes and try again.");
    } else if (response.status === 401 || response.status === 403) {
      throw new Error("Gemini API key is invalid or unauthorized.");
    }
    throw new Error(`Gemini API returned ${response.status}. Please try again.`);
  }

  const json = await response.json();
  const replyText =
    json.candidates?.[0]?.content?.parts?.[0]?.text || "";
  return replyText;
}

// ---- Existing Types ----

export interface ChatMessage {
  id?: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at?: string;
}

export interface ActionProposal {
  id: string;
  action_type: string;
  payload: any;
  status: "pending" | "approved" | "rejected" | "executed";
}

// 1. Fetch AI Conversations for a User
export async function getConversations(userId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ai_conversations")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching AI conversations:", error);
    return [];
  }
  return data || [];
}

// 2. Create a new Conversation session
export async function createConversation(userId: string, title: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ai_conversations")
    .insert({ user_id: userId, title })
    .select("*")
    .single();

  if (error) {
    console.error("Error creating AI conversation:", error);
    throw new Error(error.message);
  }
  return data;
}

// 3. Delete Conversation session
export async function deleteConversation(conversationId: string) {
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("ai_conversations")
    .delete()
    .eq("id", conversationId);

  if (error) {
    console.error("Error deleting AI conversation:", error);
    throw new Error(error.message);
  }
  return true;
}

// 4. Fetch Messages for a Conversation
export async function getConversationMessages(conversationId: string): Promise<ChatMessage[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ai_messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Error fetching AI messages:", error);
    return [];
  }
  return data || [];
}

// 5. Append message to DB (non-throwing — DB save failure should not kill chat)
export async function saveMessage(conversationId: string, role: "user" | "assistant" | "system", content: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ai_messages")
    .insert({ conversation_id: conversationId, role, content })
    .select("*")
    .single();

  if (error) {
    // Log but don't throw — message history is non-critical
    console.warn("[AI] Could not persist message to DB:", error.message);
    return null;
  }
  return data;
}

// 6. Propose an Action (saves into ai_actions)
export async function proposeAction(conversationId: string, actionType: string, payload: any) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ai_actions")
    .insert({
      conversation_id: conversationId,
      action_type: actionType,
      payload,
      status: "pending"
    })
    .select("*")
    .single();

  if (error) {
    console.error("Error proposing AI action:", error);
    throw new Error(error.message);
  }
  return data;
}

// 7. Complete Action status and log
export async function executeActionStatus(
  actionId: string, 
  status: "approved" | "rejected" | "executed", 
  userId: string, 
  details?: string
) {
  const supabase = createAdminClient();
  
  // Update action
  const { data: updatedAction, error: actionError } = await supabase
    .from("ai_actions")
    .update({ status })
    .eq("id", actionId)
    .select("*")
    .single();

  if (actionError) {
    console.error("Error updating action status:", actionError);
    throw new Error(actionError.message);
  }

  // Create audit/log entry
  const { error: logError } = await supabase
    .from("ai_action_logs")
    .insert({
      user_id: userId,
      action_id: actionId,
      action_type: updatedAction.action_type,
      status: status === "rejected" ? "failed" : "success",
      details: details || `Action ${status} by user.`
    });

  if (logError) {
    console.error("Error writing action log:", logError);
  }

  return updatedAction;
}

// 7a. Get Conversation Actions
export async function getConversationActions(conversationId: string) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ai_actions")
    .select("id, status")
    .eq("conversation_id", conversationId);

  if (error) {
    console.error("Error fetching AI actions:", error);
    return [];
  }
  return data || [];
}

// 7b. Trigger Google Sheets Backup
export async function triggerGoogleSheetsBackup(payload: any) {
  const supabase = createAdminClient();
  
  const { data: job, error: jobErr } = await supabase
    .from("backup_jobs")
    .insert({
      name: payload.job_name || "Manual Operational Backup",
      frequency: payload.frequency || "manual",
      status: "running"
    })
    .select("*")
    .single();

  if (jobErr) throw new Error(jobErr.message);

  // Perform mock spreadsheet sync
  await new Promise(resolve => setTimeout(resolve, 1500));

  await supabase
    .from("backup_jobs")
    .update({ status: "success", last_run: new Date().toISOString() })
    .eq("id", job.id);

  await supabase.from("sync_logs").insert([
    { job_id: job.id, data_type: "attendance", records_count: 14, status: "success" },
    { job_id: job.id, data_type: "tasks", records_count: 8, status: "success" },
    { job_id: job.id, data_type: "reports", records_count: 5, status: "success" },
    { job_id: job.id, data_type: "employees", records_count: 24, status: "success" }
  ]);

  return job;
}

// 8. Main Completion Interface with context stuffing
export async function callChatAI(
  conversationId: string,
  userMessageContent: string,
  userId: string,
  userRole: string,
  userLocationId?: string | null
): Promise<{ text: string; proposal?: ActionProposal }> {
  const supabase = createAdminClient();

  // Load context from Database
  const { data: locations } = await supabase.from("locations").select("id, name");
  const { data: employees } = await supabase.from("users").select("id, full_name, email, role, location_id");
  const { data: recentTasks } = await supabase.from("tasks").select("id, title, status, priority, location_id").limit(10);
  
  // Scoped user context stuffing
  let personalTasks: any[] = [];
  let personalAttendance: any[] = [];
  let personalLeaves: any[] = [];
  let leaveBalances: any[] = [];

  if (userRole === "employee") {
    // 1. Fetch personal tasks
    const { data: pTasks } = await supabase
      .from("tasks")
      .select("id, title, status, priority, due_date")
      .eq("assigned_to", userId)
      .order("created_at", { ascending: false })
      .limit(10);
    personalTasks = pTasks || [];

    // 2. Fetch recent personal attendance
    const { data: pAtt } = await supabase
      .from("attendance_logs")
      .select("id, date, check_in, check_out, status")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(7);
    personalAttendance = pAtt || [];

    // 3. Fetch past leaves
    const { data: pLeaves } = await supabase
      .from("leave_requests")
      .select("id, leave_type, start_date, end_date, total_days, status, reason")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5);
    personalLeaves = pLeaves || [];

    // 4. Fetch personal leave balances
    const currentYear = new Date().getFullYear().toString();
    const { data: pBal } = await supabase
      .from("leave_balances")
      .select("*")
      .eq("user_id", userId)
      .eq("fiscal_year", currentYear);
    leaveBalances = pBal || [];
  } else {
    // Supervisors see pending leave requests
    const { data: pendingLeaves } = await supabase
      .from("leave_requests")
      .select("id, user_id, leave_type, start_date, end_date, total_days, reason, status")
      .eq("status", "pending")
      .limit(5);
    personalLeaves = pendingLeaves || [];
  }

  // Save user message in DB
  await saveMessage(conversationId, "user", userMessageContent);

  // Fetch full history to feed into the LLM context
  const previousMessages = await getConversationMessages(conversationId);
  
  // Format standard historical thread for API (excluding the current user message which is already included)
  const apiMessages = previousMessages.map(msg => ({
    role: msg.role === "assistant" ? "assistant" as const : "user" as const,
    content: msg.content
  }));

  // Build high-quality system context
  let systemPrompt = `You are "Workved Spaces AI", an intelligent operations assistant for Workved Spaces (Mumbai, India).
You help Employees, HRs, Managers, Directors, and Main Admins manage daily coworking operations, sync data to Google Sheets, track attendance, review reports, and submit leaves.

CURRENT TIME CONTEXT:
- India Standard Time (IST) Zone: GMT+5:30.
- Current Date/Time: ${new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })} IST.

USER CONTEXT:
- Signed-in User ID: "${userId}"
- User Role: "${userRole}"
- Assigned Location: "${userLocationId || "All Locations / Hubs"}"
`;

  if (userRole === "employee") {
    systemPrompt += `
You are interacting with an EMPLOYEE. Employees have restricted permissions. They cannot create tasks, trigger backups, or view details of other employees.
Instead, help them view their own status, check their tasks, see check-in/out logs, and request leave.

PERSONAL DATA CONTEXT FOR THIS EMPLOYEE:
- Active Tasks: ${JSON.stringify(personalTasks, null, 2)}
- Recent Attendance Logs: ${JSON.stringify(personalAttendance, null, 2)}
- Leave Balance Sheet (Current Fiscal Year): ${JSON.stringify(leaveBalances, null, 2)}
- Past Leave Applications: ${JSON.stringify(personalLeaves, null, 2)}

SUPPORTED ACTION PROPOSALS FOR EMPLOYEES:
Whenever the employee requests leave, you MUST propose a structured action inside a custom XML \`<action_proposal type="submit_leave_request"></action_proposal>\` block containing valid JSON.
1. submit_leave_request:
   Payload Format:
   {
     "leave_type": "sick" | "casual" | "earned" | "maternity" | "paternity",
     "start_date": "YYYY-MM-DD",
     "end_date": "YYYY-MM-DD",
     "total_days": 2,
     "reason": "Specify the brief reason for the leave application"
   }

Example of leave application proposal:
User: "Request a sick leave for 2 days starting tomorrow"
Response:
"I have formulated a sick leave request for 2 days starting tomorrow (${new Date(Date.now() + 86400000).toISOString().split('T')[0]}). Please review the request below and click 'Submit Request' to submit it to HR for approval.

<action_proposal type="submit_leave_request">
{
  "leave_type": "sick",
  "start_date": "${new Date(Date.now() + 86400000).toISOString().split('T')[0]}",
  "end_date": "${new Date(Date.now() + 86400000 + 86400000).toISOString().split('T')[0]}",
  "total_days": 2,
  "reason": "Feeling unwell, need rest as advised by physician."
}
</action_proposal>"

CRITICAL RULES FOR EMPLOYEES:
- DO NOT propose create_task, bulk_assign, or google_sheets_backup for employees. They are not authorized!
- Always display their leave balances nicely if they ask about their available leave.
`;
  } else {
    systemPrompt += `
You are interacting with a SUPERVISORY STAFF (role: "${userRole}"). You help them run location operations, check attendance, summarize EOD logs, and coordinate tasks.

ERP/CRM STATIC METADATA (Use exact IDs for generating proposed actions):
Locations:
${JSON.stringify(locations || [], null, 2)}

Active Employees:
${JSON.stringify(employees || [], null, 2)}

Recent Tasks Sample:
${JSON.stringify(recentTasks || [], null, 2)}

Recent Pending Leave Requests:
${JSON.stringify(personalLeaves || [], null, 2)}

OPERATIONAL CAPABILITIES & ACTION PROPOSALS:
You operate as a SUPERVISED ASSISTANT. Whenever the supervisor wants to mutate the system, you MUST propose a structured action inside a custom XML \`<action_proposal type="..."></action_proposal>\` block containing valid JSON.

Supported Action Proposal Types:
1. create_task:
   Payload Format:
   {
     "title": "Task title",
     "description": "Task description details...",
     "location_id": "UUID string",
     "priority": "low" | "medium" | "high",
     "due_date": "YYYY-MM-DD",
     "assigned_to": "Employee UUID string (optional)",
     "assignment_role": "Employee role string (optional)",
     "assignment_location_id": "Location UUID string (optional)"
   }

2. bulk_assign:
   Payload Format:
   {
     "title": "Task title",
     "description": "Details...",
     "priority": "low" | "medium" | "high",
     "due_date": "YYYY-MM-DD",
     "assignment_role": "community_manager"
   }

3. submit_report:
   Payload Format:
   {
     "report_type": "work_report" | "facility_audit" | "inventory_check" | "community_incident" | "morning" | "midday" | "end_of_day",
     "location_id": "UUID string",
     "content": "Overall summary of the report...",
     "completed_work": "List of completed work (optional)",
     "pending_work": "List of pending work (optional)",
     "blockers": "Any blockers (optional)",
     "notes": "Extra notes (optional)",
     "metadata": {
       "cleanliness_score": "1" | "2" | "3" | "4" | "5",
       "maintenance": "Description of maintenance issues",
       "hvac": "working" | "broken" | "degraded",
       "internet": "stable" | "slow" | "offline",
       "stock": {
         "coffee": "ok" | "low" | "out",
         "tea": "ok" | "low" | "out",
         "stationery": "ok" | "low" | "out",
         "paper": "ok" | "low" | "out"
       },
       "parties": "Names/details of parties involved",
       "resolution_status": "Details on how it was resolved"
     }
   }

4. google_sheets_backup:
   Payload Format:
   {
     "job_name": "Manual Full Backup",
     "frequency": "manual"
   }

EXAMPLES OF PROPOSING AN ACTION:
User: "Assign hub cleaning task to Andheri's Community Managers"
Response:
"I have formulated a plan to assign the Andheri hub cleaning task to Andheri's community managers. Please confirm the action below.

<action_proposal type="create_task">
{
  "title": "Andheri Hub Cleaning Audit",
  "description": "Perform a complete walk-through cleaning audit of the desks, cafeteria, and conference rooms.",
  "location_id": "andheri-location-uuid-here",
  "priority": "high",
  "assignment_role": "community_manager",
  "assignment_location_id": "andheri-location-uuid-here",
  "due_date": "${new Date(Date.now() + 86400000).toISOString().split('T')[0]}"
}
</action_proposal>"

User: "Submit end of day report for Andheri: completed client greeting, pending cleaning desk, no blockers, internet slow"
Response:
"I have formulated a report submission for Andheri Hub. Please confirm the action below.

<action_proposal type="submit_report">
{
  "report_type": "end_of_day",
  "location_id": "andheri-location-uuid-here",
  "content": "Routine end of day summary report.",
  "completed_work": "Client greeting completed successfully.",
  "pending_work": "Cleaning desk tasks outstanding.",
  "blockers": "None.",
  "notes": "Internet was slow towards the end of the shift.",
  "metadata": {
    "internet": "slow"
  }
}
</action_proposal>"

CRITICAL RULES:
- ALWAYS extract the exact UUIDs for users or locations from the provided context. Do NOT invent UUIDs.
- DO NOT execute mutations yourself; always output the exact XML wrapper containing valid JSON.
- Be concise, professional, warm, and highly functional. Emphasize metrics and clear status.
`;
  }

  const finalMessages: { role: "system" | "user" | "assistant"; content: string }[] = [
    { role: "system", content: systemPrompt },
    ...apiMessages
  ];

  try {
    const replyText = await callGemini(finalMessages, 0.3);

    // Save AI reply in DB
    await saveMessage(conversationId, "assistant", replyText);

    // Extract action proposals if present using regex
    let proposal: ActionProposal | undefined = undefined;
    const proposalRegex = /<action_proposal\s+type="([^"]+)">([\s\S]*?)<\/action_proposal>/i;
    const match = replyText.match(proposalRegex);

    if (match) {
      const actionType = match[1];
      const payloadStr = match[2].trim();
      try {
        const payload = JSON.parse(payloadStr);
        // Create the pending action in database
        const dbProposal = await proposeAction(conversationId, actionType, payload);
        proposal = {
          id: dbProposal.id,
          action_type: dbProposal.action_type,
          payload: dbProposal.payload,
          status: dbProposal.status
        };
      } catch (parseErr) {
        console.error("Error parsing proposed action payload JSON:", parseErr, payloadStr);
      }
    }

    return { text: replyText, proposal };
  } catch (error) {
    console.error("AI Completion error:", error);
    throw error;
  }
}

// AI Smart-Fill Parser for Tasks
export async function parseRawTextForTask(rawText: string): Promise<any> {
  const supabase = createAdminClient();
  const { data: locations } = await supabase.from("locations").select("id, name");
  const { data: employees } = await supabase.from("users").select("id, full_name, email, role, location_id");

  const systemPrompt = `You are a structured data extractor. Your goal is to parse raw text and return a valid JSON object matching the task schema.
Current Date: ${new Date().toISOString().split('T')[0]}

AVAILABLE LOCATIONS:
${JSON.stringify(locations || [])}

AVAILABLE EMPLOYEES:
${JSON.stringify(employees || [])}

Return a JSON object matching this structure:
{
  "title": "Short title",
  "description": "Longer details",
  "location_id": "UUID from locations list, or null",
  "priority": "low" | "medium" | "high" (default to "medium"),
  "due_date": "YYYY-MM-DD",
  "assigned_to": "Employee UUID if name mentioned, or null",
  "assignment_role": "employee" | "community_manager" | null,
  "assignment_location_id": "UUID from locations list if role assignment mentions location, or null"
}

Rule:
- If a name is mentioned, match it with the closest employee name and put their ID in "assigned_to".
- If a location name is mentioned, match it with the closest location name and put its ID in "location_id" and/or "assignment_location_id".
- If a due date is relative (e.g. "tomorrow", "by Friday"), calculate the correct YYYY-MM-DD.
- Return ONLY valid JSON. No Markdown formatting, no code blocks, no trailing text.`;

  const text = await callGemini(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: rawText }
    ],
    0.1
  );

  const cleanJson = text.replace(/```json/g, "").replace(/```/g, "").trim();
  return JSON.parse(cleanJson);
}

// AI Smart-Fill Parser for Reports
export async function parseRawTextForReport(rawText: string): Promise<any> {
  const supabase = createAdminClient();
  const { data: locations } = await supabase.from("locations").select("id, name");

  const systemPrompt = `You are a structured data extractor. Your goal is to parse raw text and return a valid JSON object matching the report schema.
Current Date: ${new Date().toISOString().split('T')[0]}

AVAILABLE LOCATIONS:
${JSON.stringify(locations || [])}

Return a JSON object matching this structure:
{
  "report_type": "work_report" | "facility_audit" | "inventory_check" | "community_incident" | "morning" | "midday" | "end_of_day" (choose best match based on content, default "work_report"),
  "location_id": "UUID from locations list, or null",
  "content": "Overall summary of the report",
  "completed_work": "List of completed tasks/activities",
  "pending_work": "List of pending tasks/activities",
  "blockers": "Any blockers/issues",
  "cleanliness": "1" | "2" | "3" | "4" | "5" (cleanliness score, default "4"),
  "maintenance_issues": "Description of any maintenance issues",
  "hvac_status": "working" | "broken" | "degraded" (default "working"),
  "internet_status": "stable" | "slow" | "offline" (default "stable"),
  "stock_coffee": "ok" | "low" | "out" (default "ok"),
  "stock_tea": "ok" | "low" | "out" (default "ok"),
  "stock_stationery": "ok" | "low" | "out" (default "ok"),
  "stock_paper": "ok" | "low" | "out" (default "ok"),
  "incident_parties": "Names/details of parties in incident, if any",
  "incident_resolution": "Resolution status if community incident, if any",
  "notes": "Any extra notes"
}

Rule:
- Choose the best matching report_type based on the content. E.g. cleanliness/maintenance is discussed = "facility_audit"; coffee/tea stock = "inventory_check"; incident = "community_incident".
- Match the location name to the closest location name in the list and put its ID in "location_id".
- Return ONLY valid JSON. No Markdown formatting, no code blocks, no trailing text.`;

  const text = await callGemini(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: rawText }
    ],
    0.1
  );

  const cleanJson = text.replace(/```json/g, "").replace(/```/g, "").trim();
  return JSON.parse(cleanJson);
}
