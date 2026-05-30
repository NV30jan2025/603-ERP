// ============================================
// AI Voice Intent Parser & Action Engine
// Parses natural language into structured ERP intents
// ============================================

import { createAdminClient } from "@/lib/supabase/admin";

// ---- Types ----
export type VoiceIntent =
  | "task_update" | "task_create" | "task_assign"
  | "attendance_checkin" | "attendance_checkout" | "attendance_correction"
  | "report_generate" | "report_query"
  | "leave_request" | "escalation_create"
  | "analytics_query" | "workflow_execute"
  | "employee_query" | "location_query"
  | "general_question" | "greeting" | "confirmation" | "rejection" | "unknown";

export interface ParsedIntent {
  intent: VoiceIntent;
  confidence: number;
  entities: Record<string, any>;
  suggestedAction?: SuggestedAction;
  followUpQuestion?: string;
}

export interface SuggestedAction {
  type: string;
  label: string;
  description: string;
  payload: Record<string, any>;
  requiresConfirmation: boolean;
}

export interface VoiceActionResult {
  success: boolean;
  message: string;
  data?: any;
  followUp?: string;
  followUpAction?: SuggestedAction;
}

// ---- Intent Detection Patterns ----
const INTENT_PATTERNS: { intent: VoiceIntent; patterns: RegExp[]; weight: number }[] = [
  // Task Updates
  {
    intent: "task_update",
    patterns: [
      /i (?:have )?(?:completed?|finished|done(?: with)?)/i,
      /(?:tasks?|work) (?:is |are )?(?:completed?|done|finished)/i,
      /(?:today'?s?|my) (?:tasks?|work)/i,
      /(?:updated?|fix(?:ed)?|resolved?|built|created?|installed?|reset)/i,
      /eod|end of day|daily update/i,
    ],
    weight: 0.85,
  },
  // Task Creation
  {
    intent: "task_create",
    patterns: [
      /create (?:a )?(?:new )?task/i,
      /add (?:a )?(?:new )?task/i,
      /new task (?:for|to)/i,
    ],
    weight: 0.9,
  },
  // Task Assignment
  {
    intent: "task_assign",
    patterns: [
      /assign (?:a )?(?:.*)?(?:task|work) to/i,
      /assign (?:.*)?to (?:all )?(?:community manager|manager|employee|hr)/i,
      /give (?:.*)?task to/i,
    ],
    weight: 0.9,
  },
  // Attendance
  {
    intent: "attendance_checkin",
    patterns: [
      /check(?:\s|-)?in/i,
      /mark (?:my )?attendance/i,
      /i(?:'m| am) (?:here|in|at (?:work|office))/i,
      /punch in/i,
      /mark (?:my )?login/i,
      /check (?:me )?in/i,
      /mark (?:my )?entry/i,
      /start (?:my )?(?:duty|shift)/i,
      /mera\s+attendance\s+(?:laga|lagao|lagaye|laga\s+do|laga\s+dena)/i,
      /mazi\s+attendance\s+(?:lava|lav|lavha)/i,
      /attendance\s+(?:laga|lagao|lava)/i,
      /check(?:\s|-)?in\s+kara/i,
    ],
    weight: 0.95,
  },
  {
    intent: "attendance_checkout",
    patterns: [
      /check(?:\s|-)?out/i,
      /(?:i'm|i am) (?:leaving|going|done for today)/i,
      /punch out/i,
      /sign(?:ing)? out/i,
      /mark (?:my )?logout/i,
      /exit (?:my )?attendance/i,
      /check (?:me )?out/i,
      /mark (?:my )?exit/i,
      /conclude (?:my )?(?:shift|duty|session)/i,
      /end (?:my )?day/i,
      /finish (?:my )?(?:shift|duty)/i,
      /duty (?:complete|finished)/i,
      /mera\s+(?:checkout|check(?:\s|-)?out)\s+(?:laga|lagao|lagaye|kara|kar\s+do)/i,
      /exit\s+kar\s+do/i,
      /baher\s+(?:padaychay|pad)/i,
      /sign(?:\s|-)?out\s+kara/i,
    ],
    weight: 0.95,
  },
  {
    intent: "attendance_correction",
    patterns: [
      /(?:forgot|missed|didn't) (?:mark|punch|check)/i,
      /(?:correct|fix|update) (?:my )?attendance/i,
      /i (?:came|arrived|reached) at/i,
    ],
    weight: 0.9,
  },
  // Reports
  {
    intent: "report_generate",
    patterns: [
      /generate (?:a |my )?(?:.*)?report/i,
      /create (?:a )?(?:.*)?(?:report|summary)/i,
      /(?:eod|morning|midday|daily|weekly) (?:report|summary)/i,
      /summarize (?:today|my work|this week)/i,
    ],
    weight: 0.85,
  },
  {
    intent: "report_query",
    patterns: [
      /show (?:me )?(?:.*)?report/i,
      /(?:what|how) (?:is|are|was|were) (?:the )?(?:report|status)/i,
    ],
    weight: 0.8,
  },
  // Leave
  {
    intent: "leave_request",
    patterns: [
      /(?:apply|request|take|need) (?:.*)?leave/i,
      /(?:day|sick|casual|half)[\s-]?(?:off|leave)/i,
      /i(?:'m| am) (?:not )?(?:coming|available) (?:tomorrow|next)/i,
    ],
    weight: 0.9,
  },
  // Escalation
  {
    intent: "escalation_create",
    patterns: [
      /(?:create|raise|report|file) (?:.*)?(?:escalation|incident|issue|complaint)/i,
      /(?:urgent|critical) (?:issue|problem)/i,
    ],
    weight: 0.9,
  },
  // Analytics
  {
    intent: "analytics_query",
    patterns: [
      /show (?:me )?(?:.*)?(?:analytics|metrics|stats|statistics|dashboard)/i,
      /(?:attendance|task|report) (?:summary|analytics|stats)/i,
      /how many (?:employees|tasks|reports)/i,
      /(?:delayed|overdue|pending|absent) (?:.*)?(?:tasks?|employees?|reports?)/i,
    ],
    weight: 0.8,
  },
  // Employee Query
  {
    intent: "employee_query",
    patterns: [
      /(?:who|which|list|show) (?:.*)?employee/i,
      /(?:employees?|staff|team) (?:at|in|from)/i,
    ],
    weight: 0.75,
  },
  // Location Query
  {
    intent: "location_query",
    patterns: [
      /(?:which|list|show) (?:.*)?(?:location|office|hub|branch)/i,
    ],
    weight: 0.75,
  },
  // Greetings
  {
    intent: "greeting",
    patterns: [
      /^(?:hi|hello|hey|good (?:morning|afternoon|evening)|howdy)/i,
    ],
    weight: 0.7,
  },
  // Confirmations
  {
    intent: "confirmation",
    patterns: [
      /^(?:yes|yeah|yep|confirm|approve|ok|okay|sure|go ahead|do it|submit|ha|haan|ho|kar\s+do|chaltai|barobar)/i,
    ],
    weight: 0.95,
  },
  {
    intent: "rejection",
    patterns: [
      /^(?:no|nope|cancel|reject|stop|don'?t|never mind|na|nahi|nako|mat\s+karo|radd\s+kara)/i,
    ],
    weight: 0.95,
  },
];

// ---- Entity Extraction ----
function extractEntities(transcript: string): Record<string, any> {
  const entities: Record<string, any> = {};

  // Extract time patterns
  const timeMatch = transcript.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.)?)/gi);
  if (timeMatch) entities.times = timeMatch;

  // Extract date patterns
  const dateMatch = transcript.match(/(?:today|tomorrow|yesterday|next (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}))/gi);
  if (dateMatch) entities.dates = dateMatch;

  // Extract numbers
  const numMatch = transcript.match(/\b(\d+)\b/g);
  if (numMatch) entities.numbers = numMatch.map(Number);

  // Extract task-like items (after "completed", "finished", "done", etc.)
  const taskListMatch = transcript.match(/(?:completed?|finished|done|fixed|updated?|created?|installed?|built|resolved?|reset)\s+(.+)/i);
  if (taskListMatch) {
    const taskStr = taskListMatch[1];
    entities.taskItems = taskStr
      .split(/(?:,\s*|\s+and\s+|\.\s*)/)
      .map((t: string) => t.trim())
      .filter((t: string) => t.length > 2);
  }

  // Extract role mentions
  const roleMatch = transcript.match(/(?:community[\s-]?manager|manager|hr|director|employee|admin)/gi);
  if (roleMatch) entities.roles = roleMatch.map((r: string) => r.toLowerCase().replace(/[\s-]+/g, "_"));

  // Extract location mentions
  const locationMatch = transcript.match(/(?:mumbai|andheri|bandra|powai|thane|bhiwandi|warehouse|offsite|all (?:locations?|offices?|hubs?))/gi);
  if (locationMatch) entities.locations = locationMatch;

  // Extract priority
  const priorityMatch = transcript.match(/\b(low|medium|high|urgent|critical)\b/gi);
  if (priorityMatch) entities.priority = priorityMatch[0].toLowerCase();

  return entities;
}

// ---- Main Parser ----
export function parseVoiceIntent(transcript: string): ParsedIntent {
  const normalizedTranscript = transcript.toLowerCase().trim();
  if (!normalizedTranscript) {
    return { intent: "unknown", confidence: 0, entities: {} };
  }

  let bestIntent: VoiceIntent = "unknown";
  let bestScore = 0;

  for (const { intent, patterns, weight } of INTENT_PATTERNS) {
    for (const pattern of patterns) {
      if (pattern.test(normalizedTranscript)) {
        const score = weight;
        if (score > bestScore) {
          bestScore = score;
          bestIntent = intent;
        }
      }
    }
  }

  // If no strong match, classify as general question
  if (bestScore < 0.5) {
    bestIntent = "general_question";
    bestScore = 0.4;
  }

  const entities = extractEntities(transcript);

  return {
    intent: bestIntent,
    confidence: bestScore,
    entities,
    suggestedAction: buildSuggestedAction(bestIntent, entities, transcript),
    followUpQuestion: getFollowUpQuestion(bestIntent, entities),
  };
}

// ---- Action Builder ----
function buildSuggestedAction(intent: VoiceIntent, entities: Record<string, any>, transcript: string): SuggestedAction | undefined {
  switch (intent) {
    case "task_update":
      return {
        type: "create_work_log",
        label: "Log Completed Work",
        description: `Create work log entries for: ${(entities.taskItems || []).join(", ") || "your updates"}`,
        payload: {
          tasks: entities.taskItems || [],
          raw_transcript: transcript,
          timestamp: new Date().toISOString(),
        },
        requiresConfirmation: true,
      };

    case "task_create":
      return {
        type: "create_task",
        label: "Create New Task",
        description: `Create a new task from your description`,
        payload: {
          raw_transcript: transcript,
          priority: entities.priority || "medium",
        },
        requiresConfirmation: true,
      };

    case "task_assign":
      return {
        type: "assign_task",
        label: "Assign Task",
        description: `Assign task to ${(entities.roles || []).join(", ") || "specified team members"}`,
        payload: {
          raw_transcript: transcript,
          target_roles: entities.roles || [],
          target_locations: entities.locations || [],
        },
        requiresConfirmation: true,
      };

    case "attendance_checkin":
      return {
        type: "mark_attendance",
        label: "Check In",
        description: "Mark your attendance — check in now",
        payload: {
          action: "checkin",
          time: new Date().toISOString(),
        },
        requiresConfirmation: false,
      };

    case "attendance_checkout":
      return {
        type: "mark_attendance",
        label: "Check Out",
        description: "Mark your checkout for today",
        payload: {
          action: "checkout",
          time: new Date().toISOString(),
        },
        requiresConfirmation: false,
      };

    case "attendance_correction":
      return {
        type: "correct_attendance",
        label: "Correct Attendance",
        description: `AI-assisted attendance correction${entities.times ? ` at ${entities.times.join(", ")}` : ""}`,
        payload: {
          times: entities.times || [],
          raw_transcript: transcript,
        },
        requiresConfirmation: true,
      };

    case "report_generate":
      return {
        type: "generate_report",
        label: "Generate Report",
        description: "AI will create a report from your updates",
        payload: {
          tasks: entities.taskItems || [],
          raw_transcript: transcript,
        },
        requiresConfirmation: true,
      };

    case "escalation_create":
      return {
        type: "create_escalation",
        label: "Create Escalation",
        description: "Raise an escalation/incident",
        payload: {
          raw_transcript: transcript,
          priority: entities.priority || "high",
        },
        requiresConfirmation: true,
      };

    default:
      return undefined;
  }
}

// ---- Follow-Up Questions ----
function getFollowUpQuestion(intent: VoiceIntent, entities: Record<string, any>): string | undefined {
  switch (intent) {
    case "task_update":
      if (!entities.taskItems || entities.taskItems.length === 0) {
        return "What tasks did you complete today? Please describe them.";
      }
      return undefined;

    case "attendance_correction":
      if (!entities.times || entities.times.length === 0) {
        return "What time did you arrive at the office?";
      }
      return undefined;

    case "report_generate":
      if (!entities.taskItems || entities.taskItems.length === 0) {
        return "What work would you like to include in the report?";
      }
      return undefined;

    default:
      return undefined;
  }
}

// ---- Attendance Check ----
export async function checkUserAttendance(userId: string): Promise<{
  hasCheckedIn: boolean;
  hasCheckedOut: boolean;
  attendanceId?: string;
  checkInTime?: string;
}> {
  const supabase = createAdminClient();
  const today = new Date().toISOString().split("T")[0];

  const { data } = await supabase
    .from("attendance_logs")
    .select("id, check_in, check_out")
    .eq("user_id", userId)
    .gte("check_in", `${today}T00:00:00`)
    .lte("check_in", `${today}T23:59:59`)
    .maybeSingle();

  return {
    hasCheckedIn: !!data?.check_in,
    hasCheckedOut: !!data?.check_out,
    attendanceId: data?.id,
    checkInTime: data?.check_in,
  };
}

// ---- Smart Attendance Detection ----
export async function detectMissingAttendance(userId: string): Promise<string | null> {
  const attendance = await checkUserAttendance(userId);

  const hour = new Date().getHours();
  if (!attendance.hasCheckedIn && hour >= 9) {
    return "I noticed you haven't checked in today. What time did you arrive at the office? I can help mark your attendance.";
  }
  if (attendance.hasCheckedIn && !attendance.hasCheckedOut && hour >= 18) {
    return "You checked in but haven't checked out yet. Would you like me to mark your checkout now?";
  }
  return null;
}

// ---- Session Management ----
export async function createVoiceSession(userId: string, sessionType: string = "general") {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ai_voice_sessions")
    .insert({ user_id: userId, session_type: sessionType })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function endVoiceSession(sessionId: string, totalCommands: number, totalActions: number) {
  const supabase = createAdminClient();
  await supabase
    .from("ai_voice_sessions")
    .update({
      status: "completed",
      ended_at: new Date().toISOString(),
      total_commands: totalCommands,
      total_actions_executed: totalActions,
    })
    .eq("id", sessionId);
}

export async function logVoiceCommand(
  sessionId: string,
  userId: string,
  rawTranscript: string,
  parsed: ParsedIntent,
  aiResponse: string
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("ai_voice_commands")
    .insert({
      session_id: sessionId,
      user_id: userId,
      raw_transcript: rawTranscript,
      cleaned_transcript: rawTranscript.trim(),
      intent: parsed.intent,
      intent_confidence: parsed.confidence,
      extracted_entities: parsed.entities,
      ai_response: aiResponse,
      action_required: !!parsed.suggestedAction,
    })
    .select("id")
    .single();

  if (error) console.warn("[Voice] Command log failed:", error.message);
  return data;
}

export async function logVoiceAction(
  commandId: string | null,
  sessionId: string,
  userId: string,
  actionType: string,
  payload: Record<string, any>,
  resultStatus: string = "pending"
) {
  const supabase = createAdminClient();
  await supabase.from("ai_voice_action_logs").insert({
    command_id: commandId,
    session_id: sessionId,
    user_id: userId,
    action_type: actionType,
    action_payload: payload,
    result_status: resultStatus,
    requires_confirmation: true,
  });
}

// ---- Context Memory ----
export async function saveContextMemory(userId: string, sessionId: string, key: string, value: any) {
  const supabase = createAdminClient();
  // Upsert: update if key exists for this user+session
  const { data: existing } = await supabase
    .from("ai_context_memory")
    .select("id")
    .eq("user_id", userId)
    .eq("session_id", sessionId)
    .eq("context_key", key)
    .maybeSingle();

  if (existing) {
    await supabase
      .from("ai_context_memory")
      .update({ context_value: value, updated_at: new Date().toISOString() })
      .eq("id", existing.id);
  } else {
    await supabase.from("ai_context_memory").insert({
      user_id: userId,
      session_id: sessionId,
      context_key: key,
      context_value: value,
    });
  }
}

export async function getContextMemory(userId: string, sessionId: string) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("ai_context_memory")
    .select("context_key, context_value")
    .eq("user_id", userId)
    .eq("session_id", sessionId);

  const memory: Record<string, any> = {};
  (data || []).forEach((item) => {
    memory[item.context_key] = item.context_value;
  });
  return memory;
}

// ---- AI-Powered Intent Parser (Google Gemini) ----
export async function parseVoiceIntentWithAI(transcript: string): Promise<ParsedIntent> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("VITE_GEMINI_API_KEY is not set. Falling back to local parser.");
    return parseVoiceIntent(transcript);
  }

  const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

  const systemPrompt = `You are the "Workved Spaces AI Voice Intent Parser".
Analyze the user's spoken transcript and classify it into one of these intents:
- "task_update": User completed tasks/work (e.g. "I completed printing the flyers", "EOD update: resolved the printer issue").
- "task_create": User wants to create a new task (e.g. "create a new task to clean powai location").
- "attendance_checkin": User wants to check-in/login (e.g. "mark my attendance", "check in", "mera attendance laga do").
- "attendance_checkout": User wants to check-out/logout (e.g. "punch out", "mark checkout").
- "report_generate": User wants to generate an EOD or daily report.
- "escalation_create": User wants to raise an escalation or report an issue.
- "unknown": The message does not fit any of the above (e.g. general questions, greetings, chit-chat, or completely unrelated statements).

If you classify the intent as "unknown", you MUST return this exact friendly default guidance message as the "explanation":
"I understood your message. Could you be more specific? I can help with:

• Task updates & creation
• Attendance check-in/out
• Report generation
• Escalation management

Try saying something like 'I completed fixing the printer and updating the CRM.'"

Otherwise, extract any relevant entities (e.g. task items, times, dates, priorities) and return a structured JSON response of the parsed intent so the application can trigger the respective actions.

OUTPUT FORMAT:
You MUST respond with a single valid JSON object strictly matching this schema (do NOT wrap it in markdown block, just output the raw JSON text):
{
  "intent": "task_update" | "task_create" | "attendance_checkin" | "attendance_checkout" | "report_generate" | "escalation_create" | "unknown",
  "confidence": 0.95,
  "entities": {
    "taskItems": ["Task item 1", "Task item 2"],
    "times": ["9:30 AM"],
    "priority": "low" | "medium" | "high" | "urgent" | "critical"
  },
  "explanation": "Friendly explanation or reply message"
}
`;

  try {
    const response = await fetch(
      `${GEMINI_API_BASE}/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: transcript }],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 2048,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini parse failed with status ${response.status}`);
    }

    const result = await response.json();
    const replyText = result.candidates?.[0]?.content?.parts?.[0]?.text || "";
    const cleanJsonText = replyText.replace(/```json|```/g, "").trim();
    const data = JSON.parse(cleanJsonText);

    const intent = data.intent || "unknown";
    const confidence = data.confidence || 0.8;
    const entities = data.entities || {};

    return {
      intent,
      confidence,
      entities,
      suggestedAction: buildSuggestedAction(intent, entities, transcript),
      followUpQuestion: intent === "unknown" ? undefined : data.explanation,
    };
  } catch (err) {
    console.error("AI intent parsing failed, falling back to local:", err);
    return parseVoiceIntent(transcript);
  }
}

