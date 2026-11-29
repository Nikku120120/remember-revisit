"use server";

import { revalidatePath } from "next/cache";
import { createMemberSchema, orgStatusSchema } from "@/lib/validators";
import { requireSession } from "@/server/auth/guards";
import {
  createOrgMember,
  resetUserPassword,
  setOrganizationStatus,
} from "@/server/data/members";
import { AppError } from "@/server/errors";
import { z } from "zod";

export async function setOrgStatusAction(input: unknown) {
  const session = await requireSession();
  const parsed = orgStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Choose a valid status." };
  }
  try {
    await setOrganizationStatus(session, parsed.data.orgId, parsed.data.status);
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof AppError ? error.message : "Could not update the organization.",
    };
  }
  revalidatePath("/admin");
  return { ok: true as const };
}

export async function createOrgAdminAction(input: unknown) {
  const session = await requireSession();
  const parsed = createMemberSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check the form." };
  }
  try {
    const created = await createOrgMember(session, {
      orgId: parsed.data.orgId,
      fullName: parsed.data.fullName,
      username: parsed.data.username,
      role: "admin",
    });
    revalidatePath("/admin");
    return { ok: true as const, temporaryPassword: created.temporaryPassword, username: created.username };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof AppError ? error.message : "Could not create the admin.",
    };
  }
}

const resetSchema = z.object({ userId: z.string().min(1) });

export async function resetPasswordAction(input: unknown) {
  const session = await requireSession();
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Choose a user." };
  try {
    const result = await resetUserPassword(session, parsed.data.userId);
    revalidatePath("/admin");
    return { ok: true as const, temporaryPassword: result.temporaryPassword };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof AppError ? error.message : "Could not reset the password.",
    };
  }
}
