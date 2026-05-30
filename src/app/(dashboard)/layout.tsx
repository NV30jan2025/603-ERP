import type { ReactNode } from "react";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { Topbar } from "@/components/layout/topbar";
import { FloatingChatbot } from "@/components/layout/floating-chatbot";
import { VoiceAssistantWrapper } from "@/components/ai/VoiceAssistantWrapper";
import { ImpersonationBanner } from "@/components/layout/impersonation-banner";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <ImpersonationBanner />
        <Topbar />
        <main className="flex-1 p-4 md:p-6 animate-fade-in">
          {children}
        </main>
        <FloatingChatbot />
        <VoiceAssistantWrapper />
      </SidebarInset>
    </SidebarProvider>
  );
}
