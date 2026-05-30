import { config } from 'dotenv';
config({ path: '.env.local' });

async function main() {
  const { createAdminClient } = await import('./src/lib/supabase/admin');
  const { createVoiceSession, logVoiceCommand, parseVoiceIntent, endVoiceSession } = await import('./src/lib/ai/voice-engine');
  const { executeVoiceAction } = await import('./src/app/actions/voice-actions');

  async function testVoice() {
    const supabase = createAdminClient();
  
  // 1. Get a random user with a location_id
  const { data: user } = await supabase.from('users').select('id').not('location_id', 'is', null).limit(1).single();
  if (!user) {
    console.error("No user found!");
    return;
  }
  const userId = user.id;
  console.log("Testing with user:", userId);

  // 2. Create voice session
  const session = await createVoiceSession(userId, 'attendance');
  console.log("Created voice session:", session.id);

  // 3. Parse voice intent for check in
  const transcript = "i am here to mark my attendance punch in please";
  const parsed = parseVoiceIntent(transcript);
  console.log("Parsed Intent:", parsed.intent);

  // 4. Log voice command
  const aiResponse = "I have prepared a check-in action for you.";
  const command = await logVoiceCommand(session.id, userId, transcript, parsed, aiResponse);
  console.log("Logged voice command:", command?.id);

  // 5. Execute action if required
  if (parsed.suggestedAction) {
    console.log("Executing suggested action:", parsed.suggestedAction.type);
    const result = await executeVoiceAction(parsed.suggestedAction, userId, session.id);
    console.log("Action result:", result);
  }

  // 6. End voice session
  await endVoiceSession(session.id, 1, 1);
  console.log("Ended voice session");

  // 7. Verify tables
  const { data: sessionData } = await supabase.from('ai_voice_sessions').select('id, status, total_commands, total_actions_executed').eq('id', session.id).single();
  console.log("Session row:", sessionData);

  const { data: logData } = await supabase.from('ai_attendance_actions').select('id, action_type, user_confirmed').eq('session_id', session.id);
  console.log("Attendance Action row:", logData);

  console.log("Test Complete!");
}

  testVoice().catch(console.error);
}
main();
