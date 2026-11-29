"use server";

import { redirect } from "next/navigation";
import {
  changePasswordSchema,
  loginSchema,
  passwordSchema,
  registerOrgSchema,
} from "@/lib/validators";
import { z } from "zod";
import { getAuth } from "@/server/auth";
import { incomingHeaders, loginWithPassword } from "@/server/auth/login";
import { pathFor, requireSession } from "@/server/auth/guards";
import { clearMustChangePassword } from "@/server/data/members";
import { registerOrganization } from "@/server/data/members";
import { loadAppSession } from "@/server/auth/session";
import { AppError } from "@/server/errors";

export async function loginAction(input: unknown) {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  let session;
  try {
    session = await loginWithPassword(
      parsed.data.username,
      parsed.data.password,
      await incomingHeaders(),
    );
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof AppError ? error.message : "Could not sign in.",
    };
  }
  redirect(pathFor(session));
}

export async function registerAction(input: unknown) {
  const parsed = registerOrgSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  let session;
  try {
    await registerOrganization(parsed.data);
    session = await loginWithPassword(
      parsed.data.username,
      parsed.data.password,
      await incomingHeaders(),
    );
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof AppError ? error.message : "Could not register the organization.",
    };
  }
  redirect(pathFor(session));
}

export async function changePasswordAction(input: unknown) {
  const session = await requireSession();
  const forced = session.profile.mustChangePassword;
  const parsed = forced
    ? z
        .object({
          newPassword: passwordSchema,
          confirmPassword: z.string(),
        })
        .refine((v) => v.newPassword === v.confirmPassword, {
          message: "Passwords do not match",
          path: ["confirmPassword"],
        })
        .safeParse(input)
    : changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  if (!forced) {
    try {
      await getAuth().api.changePassword({
        body: {
          currentPassword: (input as { currentPassword: string }).currentPassword,
          newPassword: parsed.data.newPassword,
          revokeOtherSessions: true,
        },
        headers: await incomingHeaders(),
      });
    } catch {
      return { ok: false as const, error: "The current password is incorrect." };
    }
  } else {
    const { setCredentialPassword } = await import("@/server/auth/credentials");
    await setCredentialPassword(session.userId, parsed.data.newPassword);
  }
  await clearMustChangePassword(session.userId);
  const fresh = await loadAppSession(session.userId);
  redirect(pathFor(fresh ?? { ...session, profile: { ...session.profile, mustChangePassword: false } }));
}

export async function signOutAction() {
  try {
    await getAuth().api.signOut({ headers: await incomingHeaders() });
  } catch {
    // The session may already be gone. Still leave the page.
  }
  redirect("/login");
}
