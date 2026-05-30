import { createContext, useContext, ReactNode, useState, useEffect } from "react";
import { SessionData, getSession } from "@/lib/auth/session";
import { fetchUserPermissions, setActiveUserPermissions } from "@/lib/auth/permission-engine";

interface AuthContextType {
  data: SessionData | null;
  status: "authenticated" | "unauthenticated" | "loading";
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  data: null,
  status: "loading",
  refreshSession: async () => {},
});

export function AuthProvider({ 
  children 
}: { 
  children: ReactNode;
}) {
  const [session, setSession] = useState<SessionData | null>(null);
  const [status, setStatus] = useState<"authenticated" | "unauthenticated" | "loading">("loading");

  const refreshSession = async () => {
    try {
      const data = await getSession();
      if (data?.user) {
        const perms = await fetchUserPermissions(data.user.id, data.user.role);
        setActiveUserPermissions(perms);
      } else {
        setActiveUserPermissions([]);
      }
      setSession(data);
      setStatus(data ? "authenticated" : "unauthenticated");
    } catch (e) {
      console.error("Auth session load error:", e);
      setActiveUserPermissions([]);
      setSession(null);
      setStatus("unauthenticated");
    }
  };

  useEffect(() => {
    refreshSession();
  }, []);

  return (
    <AuthContext.Provider value={{ 
      data: session, 
      status,
      refreshSession
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useSession = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useSession must be used within an AuthProvider");
  }
  return context;
};
