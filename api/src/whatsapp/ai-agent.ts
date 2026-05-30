import { getSupabase } from "../lib/supabase.js";

/** User object from database lookup */
interface WaUser {
  id: string;
  full_name: string;
  email: string;
  role: string;
  whatsapp_number: string;
  whatsapp_opted_in: boolean;
  location_id: string | null;
}

/**
 * Handle unrecognized messages or explicit ASK requests using Gemini 2.5 Flash via HackClub proxy.
 * Context-aware system prompt is populated with user context and static HR policies.
 */
export async function handleAIQuery(user: WaUser, messageText: string): Promise<string> {
  const isEnabled = process.env.WHATSAPP_AI_ENABLED === "true";
  const apiKey = process.env.HACKCLUB_API_KEY;

  if (!isEnabled || !apiKey) {
    return `👋 Hi ${user.full_name}! I didn't understand that. Reply HELP to see commands.`;
  }

  const supabase = getSupabase();

  try {
    // 1. Get Location name and details
    let locationName = "None Assigned";
    if (user.location_id) {
      const { data: loc } = await supabase
        .from("locations")
        .select("name, city, address")
        .eq("id", user.location_id)
        .single();
      if (loc) {
        locationName = `${loc.name} (${loc.city || ""}, ${loc.address || ""})`;
      }
    }

    // 2. Get today's attendance status in IST
    const now = new Date();
    const offset = 5.5 * 60 * 60 * 1000; // IST is UTC + 5:30
    const istDate = new Date(now.getTime() + offset);
    const todayStr = istDate.toISOString().split("T")[0]; // YYYY-MM-DD

    const { data: todayAttendance } = await supabase
      .from("attendance_logs")
      .select("*")
      .eq("user_id", user.id)
      .gte("check_in", `${todayStr}T00:00:00`)
      .order("check_in", { ascending: false })
      .limit(1);

    let attendanceStatus = "Not checked in today";
    if (todayAttendance && todayAttendance.length > 0) {
      const log = todayAttendance[0];
      if (log.check_out) {
        attendanceStatus = `Checked in at ${new Date(log.check_in).toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata' })} and checked out at ${new Date(log.check_out).toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata' })}`;
      } else {
        attendanceStatus = `Checked in at ${new Date(log.check_in).toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata' })} (Still active)`;
      }
    }

    // 3. Get pending tasks count
    const { count: pendingTasksCount } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("assigned_to", user.id)
      .in("status", ["pending", "in_progress"]);

    // 4. Get leave balances for current calendar year (Indian Financial Year)
    const month = now.getMonth();
    const year = now.getFullYear();
    const currentYear = (month < 3 ? year - 1 : year).toString();
    const { data: leaveBalances } = await supabase
      .from("leave_balances")
      .select("leave_type, total_allocated, used, pending, carried_forward")
      .eq("user_id", user.id)
      .eq("fiscal_year", currentYear);

    let leaveBalanceText = "No leave balances found for " + currentYear;
    if (leaveBalances && leaveBalances.length > 0) {
      leaveBalanceText = leaveBalances
        .map((b) => {
          const rem = Number(b.total_allocated) - Number(b.used);
          return `• ${b.leave_type.toUpperCase()}: Allocated ${b.total_allocated}, Used ${b.used}, Remaining ${rem} days`;
        })
        .join("\n");
    }

    // 5. Fetch locations and employees for context if user is a supervisor (admin, director, manager, hr)
    let employeesContext = "";
    let locationsContext = "";
    const isSupervisor = ["main_admin", "director", "manager", "hr"].includes(user.role);
    if (isSupervisor) {
      const { data: employees } = await supabase
        .from("users")
        .select("id, full_name, role")
        .eq("is_active", true)
        .neq("role", "client");
      if (employees && employees.length > 0) {
        employeesContext = "\nActive Employees for Task Assignment:\n" + employees.map(e => `- ${e.full_name} (${e.role}): ID = ${e.id}`).join("\n");
      }
      
      const { data: locations } = await supabase
        .from("locations")
        .select("id, name")
        .eq("is_active", true);
      if (locations && locations.length > 0) {
        locationsContext = "\nActive Locations:\n" + locations.map(l => `- ${l.name}: ID = ${l.id}`).join("\n");
      }
    }

    // 6. Construct System Prompt
    const systemPrompt = `You are the autonomous AI Assistant for 603 Coworking's ERP system.
You are communicating with the user via WhatsApp.

User Details:
- Name: ${user.full_name}
- Email: ${user.email}
- Role: ${user.role}
- Assigned Location: ${locationName}

Today's Date: ${todayStr} (IST)
Attendance Status Today: ${attendanceStatus}
Pending Tasks: ${pendingTasksCount ?? 0} tasks
Leave Balances (Indian FY ${currentYear}):
${leaveBalanceText}
${employeesContext}
${locationsContext}

603 Coworking HR & Operational Policies:
- Office Timings: Mon-Sat, 9:30 AM to 6:30 PM. Weekly off is Sunday.
- Geofencing: Check-in/check-out is only permitted when within 100 meters of the assigned office location's coordinates.
- Leave Accruals:
  * Casual Leave (CL): 1.5 days accrued per month (reduced to 1.0 day if attendance is under 80% in the prior month). Maximum 18 days per year. Requires 1 day prior approval.
  * Sick Leave (SL): 1.0 day accrued per month flat. Maximum 12 days per year. Medical certificate needed for more than 2 consecutive days.
  * Earned Leave (EL): 1.0 day accrued per month after 6 months of continuous service and if attendance is at least 90%. Maximum 15 days per year. Requires 15 days prior approval.
  * Paid Leave: Flat +1.0 Paid Leave accrued monthly per employee, stackable up to a limit of 12.0 days.
  * Work From Home (WFH): Up to 2 days per month, requires manager approval.
- Overtime: Worked hours beyond 9 hours/day or hours on public holidays can be offset at 1.5x hourly rate if approved by managers.
- Consolidated Workspace: Check-in, check-out, and attendance history are unified under a single Attendance tab on the portal.

CRITICAL INSTRUCTIONS:
- You are an AI assistant capable of proposing changes using XML action proposal payloads.
- When the user asks to perform an action (like applying for leave, submitting a work report, or assigning a task), you MUST include an XML block at the end of your response with the matching action parameters, AND explain to the user in your text response that they will need to click the "Confirm Action" button to execute it.
- Action Proposal XML Formats (Do not wrap the JSON inside the XML tags with backticks or code fences, just output raw JSON):
  1. For task assignment (Allowed only for Supervisors: main_admin, director, manager, hr):
     <action_proposal type="create_task">
     {
       "title": "Task title",
       "description": "Task description",
       "assigned_to": "employee_id_uuid",
       "priority": "low" | "medium" | "high" | "urgent",
       "due_date": "YYYY-MM-DD"
     }
     </action_proposal>
  2. For leave applications (Allowed for all roles except clients):
     <action_proposal type="submit_leave_request">
     {
       "leave_type": "casual" | "sick" | "earned" | "paid" | "unpaid",
       "start_date": "YYYY-MM-DD",
       "end_date": "YYYY-MM-DD",
       "reason": "Detailed reason",
       "total_days": 1
     }
     </action_proposal>
  3. For daily work reports (Allowed for all roles except clients):
     <action_proposal type="submit_report">
     {
       "work_done": "Details of work completed",
       "blockers": "Details of blocker issues or 'None'",
       "productivity_rating": 1
     }
     </action_proposal>

- Rules for proposals:
  * Only propose actions that the user explicitly requests or confirms.
  * Ensure the payload matches the exact JSON schema.
  * For dates, resolve relative references (e.g. "tomorrow", "next Monday") using the current date: ${todayStr}.
  * Resolve employee names to their exact IDs from the Active Employees list. If the user doesn't specify a valid employee or name is ambiguous, ask them to clarify instead of guessing the ID.
  * For leaves, check the start/end dates and calculate total_days (excluding Sundays if appropriate).

- Keep responses concise, clear, and friendly, optimized for WhatsApp message reading. Do not use markdown tables or complex formatting. Use lists and bold text where appropriate.
`;

    // Make request to Gemini via HackClub API Proxy
    const response = await fetch("https://ai.hackclub.com/proxy/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: messageText }
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      console.error("[WhatsApp AI Agent] API request failed with status:", response.status);
      return `👋 Hi ${user.full_name}! I encountered an issue processing your query with AI. Please try one of our standard commands or try again later.`;
    }

    const result = await response.json() as any;
    let reply = result?.choices?.[0]?.message?.content || "";

    return reply.trim();

  } catch (error) {
    console.error("[WhatsApp AI Agent] Error:", error);
    return `👋 Hi ${user.full_name}! I had trouble connecting to the AI system. Reply HELP to see standard commands.`;
  }
}
