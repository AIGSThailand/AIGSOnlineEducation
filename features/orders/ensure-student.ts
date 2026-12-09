import { createAdminClient } from "@/lib/supabase/admin";
import { getClientEnv } from "@/lib/env/client";

export type EnsureStudentInput = {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
};

export type EnsureStudentResult =
  | { ok: true; userId: string; created: boolean; invited: boolean }
  | { ok: false; error: string };

/**
 * Resolve a student for offline checkout: invite a new account, or reuse an existing profile by email.
 * Invite email is sent when a new auth user is created so they can set a password later.
 */
export async function ensureStudentForOfflineOrder(
  input: EnsureStudentInput
): Promise<EnsureStudentResult> {
  const email = input.email.trim().toLowerCase();
  if (!email) return { ok: false, error: "Enter a valid email." };

  const firstName = input.firstName?.trim() || null;
  const lastName = input.lastName?.trim() || null;
  const admin = createAdminClient();

  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id, first_name, last_name")
    .ilike("email", email)
    .maybeSingle<{ id: string; first_name: string | null; last_name: string | null }>();

  if (existingProfile?.id) {
    const nextFirst = firstName || existingProfile.first_name;
    const nextLast = lastName || existingProfile.last_name;
    if (nextFirst !== existingProfile.first_name || nextLast !== existingProfile.last_name) {
      await admin
        .from("profiles")
        .update({
          first_name: nextFirst,
          last_name: nextLast,
          updated_at: new Date().toISOString(),
        } as never)
        .eq("id", existingProfile.id);
    }
    return { ok: true, userId: existingProfile.id, created: false, invited: false };
  }

  const { NEXT_PUBLIC_APP_URL: origin } = getClientEnv();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${origin}/api/auth/callback`,
    data: {
      role: "student",
      first_name: firstName || undefined,
      last_name: lastName || undefined,
    },
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("already") || msg.includes("registered")) {
      const { data: raced } = await admin
        .from("profiles")
        .select("id")
        .ilike("email", email)
        .maybeSingle<{ id: string }>();
      if (raced?.id) {
        return { ok: true, userId: raced.id, created: false, invited: false };
      }
      return {
        ok: false,
        error:
          "A user with this email already exists. Switch to “Existing student” and search for them.",
      };
    }
    return { ok: false, error: error.message };
  }

  const userId = data.user?.id;
  if (!userId) {
    return { ok: false, error: "Invite succeeded but no user id was returned." };
  }

  // Trigger creates the profile; ensure role + names are set for reception.
  await admin
    .from("profiles")
    .update({
      role: "student",
      first_name: firstName,
      last_name: lastName,
      email,
      updated_at: new Date().toISOString(),
    } as never)
    .eq("id", userId);

  return { ok: true, userId, created: true, invited: true };
}
