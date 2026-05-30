import { AuthProvider } from "@/components/auth-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { ReactNode } from "react";

export function Providers({ 
  children,
}: { 
  children: ReactNode;
}) {
  return (
    <AuthProvider>
      <TooltipProvider delay={300}>
        {children}
      </TooltipProvider>
    </AuthProvider>
  );
}
