// ============================================
// VoiceAssistantWrapper — Auth-aware mount point
// Renders the floating voice assistant with user context
// ============================================
"use client";

import { useSession } from "@/components/auth-provider";
import VoiceAssistant from "@/components/ai/VoiceAssistant";

export function VoiceAssistantWrapper() {
  const { data: session, status } = useSession();

  if (status !== "authenticated" || !session) return null;

  return (
    <VoiceAssistant
      userId={session.user.id}
      userRole={session.user.role || "employee"}
      locationId={session.user.locationId || null}
      userName={session.user.name || session.user.email?.split("@")[0]}
    />
  );
}
