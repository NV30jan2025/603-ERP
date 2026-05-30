import { createAdminClient } from "@/lib/supabase/admin";
import bcrypt from "bcryptjs";
import { createSession, deleteSession, getSession } from "@/lib/auth/session";
import { type UserRole } from "@/types";

export async function login(data: any) {
  const email = data.email || data.get?.("email");
  const password = data.password || data.get?.("password");

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  const supabase = createAdminClient();

  try {
    // Fetch user
    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("email", email)
      .eq("is_active", true)
      .is("deleted_at", null)
      .single();

    if (error || !user) {
      return { error: "Invalid email or password" };
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return { error: "Invalid email or password" };
    }

    // Create session
    await createSession({
      id: user.id,
      email: user.email,
      name: user.full_name,
      role: user.role as UserRole,
      forcePasswordReset: user.force_password_reset,
      locationId: user.location_id,
      avatarUrl: user.avatar_url,
    });

    // Log login
    await supabase.from("audit_logs").insert({
      user_id: user.id,
      action: "login",
      entity_type: "auth",
      entity_id: user.id,
    });

    return { success: true, forcePasswordReset: user.force_password_reset };
  } catch (err: any) {
    console.error("Login error:", err);
    return { error: "An unexpected error occurred" };
  }
}

export async function logout() {
  await deleteSession();
  return { success: true };
}

export async function resetPassword(data: any) {
  const { newPassword } = data;
  const session = await getSession();

  if (!session?.user?.id) {
    return { error: "Not authenticated" };
  }

  const supabase = createAdminClient();

  try {
    const password_hash = await bcrypt.hash(newPassword, 10);

    const { error } = await supabase
      .from("users")
      .update({
        password_hash,
        force_password_reset: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", session.user.id);

    if (error) {
      return { error: error.message };
    }

    // Log the event
    await supabase.from("audit_logs").insert({
      user_id: session.user.id,
      action: "password_reset",
      entity_type: "auth",
      entity_id: session.user.id,
    });

    // Update local session
    if (session?.user) {
      await createSession({
        ...session.user,
        forcePasswordReset: false
      });
    }

    return { success: true };
  } catch (err: any) {
    console.error("Reset password error:", err);
    return { error: "An unexpected error occurred" };
  }
}
