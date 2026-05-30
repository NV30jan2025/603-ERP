import { SignJWT, jwtVerify } from "jose";
import { type UserRole } from "@/types";

const SESSION_STORAGE_KEY = "erp_session";
const SESSION_SECRET_KEY = "erp_session_secret";

function getSessionStorage() {
  if (typeof window === "undefined") return null;
  return window.sessionStorage;
}

function getSigningSecret() {
  const configuredSecret = import.meta.env.VITE_AUTH_SECRET;
  if (configuredSecret && configuredSecret.trim().length > 0) {
    return configuredSecret;
  }

  const storage = getSessionStorage();
  if (!storage) {
    throw new Error("Session storage unavailable");
  }

  let runtimeSecret = storage.getItem(SESSION_SECRET_KEY);
  if (!runtimeSecret) {
    const bytes = new Uint8Array(32);
    globalThis.crypto.getRandomValues(bytes);
    runtimeSecret = Array.from(bytes)
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    storage.setItem(SESSION_SECRET_KEY, runtimeSecret);
  }

  return runtimeSecret;
}

function getSigningKey() {
  return new TextEncoder().encode(getSigningSecret());
}

export interface SessionData {
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    forcePasswordReset?: boolean;
    locationId?: string | null;
    avatarUrl?: string | null;
  };
  impersonator?: SessionData["user"];
  expires: string;
}

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSigningKey());
}

export async function decrypt(input: string): Promise<any> {
  try {
    const { payload } = await jwtVerify(input, getSigningKey(), {
      algorithms: ["HS256"],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

export async function getSession(): Promise<SessionData | null> {
  const storage = getSessionStorage();
  if (!storage) return null;

  const session = storage.getItem(SESSION_STORAGE_KEY);
  if (!session) return null;

  const payload = await decrypt(session);
  if (!payload?.user || !payload?.expires) {
    storage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }

  const expiresAt = new Date(payload.expires);
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
    storage.removeItem(SESSION_STORAGE_KEY);
    return null;
  }

  return payload as SessionData;
}

export async function createSession(userData: SessionData["user"]) {
  const storage = getSessionStorage();
  if (!storage) return;

  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const session = await encrypt({
    user: {
      ...userData
    },
    expires
  });
  storage.setItem(SESSION_STORAGE_KEY, session);
}

export async function deleteSession() {
  const storage = getSessionStorage();
  if (!storage) return;
  storage.removeItem(SESSION_STORAGE_KEY);
}

export async function impersonateUser(targetUser: SessionData["user"]) {
  const currentSession = await getSession();
  if (!currentSession) return;

  // Don't impersonate if already impersonating
  if (currentSession.impersonator) return;

  const newSession: SessionData = {
    user: targetUser,
    impersonator: currentSession.user,
    expires: currentSession.expires,
  };

  const encrypted = await encrypt(newSession);
  const storage = getSessionStorage();
  if (!storage) return;
  storage.setItem(SESSION_STORAGE_KEY, encrypted);
}

export async function stopImpersonation() {
  const currentSession = await getSession();
  if (!currentSession || !currentSession.impersonator) return;

  const restoredSession: SessionData = {
    user: currentSession.impersonator,
    expires: currentSession.expires,
  };

  const encrypted = await encrypt(restoredSession);
  const storage = getSessionStorage();
  if (!storage) return;
  storage.setItem(SESSION_STORAGE_KEY, encrypted);
}
