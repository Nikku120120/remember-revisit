import { and, desc, eq, inArray, ne, sql } from "drizzle-orm";
import { DEFAULT_CONSENT_NOTICE, DEFAULT_WHATSAPP_TEMPLATE, PAGE_SIZE } from "@/lib/defaults";
import { labelPresets, type LabelPresetId } from "@/lib/labels";
import { normalizeIndianPhone } from "@/lib/phone";
import { normalizeUsername } from "@/lib/username";
import type { RegisterOrgInput } from "@/lib/validators";
import {
  createCredentialUser,
  deleteAuthUser,
  deleteUserSessions,
  setCredentialPassword,
} from "@/server/auth/credentials";
import { generateTemporaryPassword } from "@/server/auth/passwords";
import { requireApprovedOrg, requireRole } from "@/server/auth/permissions";
import type { AppSession } from "@/server/auth/types";
import { writeAudit } from "@/server/db/audit";
import { organizations, profiles, type OrgStatus, type Profile } from "@/server/db/schema";
import { withSystem, withTenant, type TenantTx } from "@/server/db/tenant";
import { AppError } from "@/server/errors";

async function assertCanRemoveAdmin(tx: TenantTx, target: Profile) {
  if (target.role !== "admin" || !target.isActive || !target.orgId) return;
  const others = await tx
    .select({ userId: profiles.userId })
    .from(profiles)
    .where(
      and(
        eq(profiles.orgId, target.orgId),
        eq(profiles.role, "admin"),
        eq(profiles.isActive, true),
        ne(profiles.userId, target.userId),
      ),
    );
  if (others.length === 0) {
    throw new AppError(
      "LAST_ADMIN",
      "The last active admin of an organization cannot be deactivated or demoted.",
    );
  }
}

async function loadTarget(tx: TenantTx, actor: AppSession, userId: string) {
  const rows = await tx.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  const target = rows[0];
  if (!target) throw new AppError("NOT_FOUND", "User not found.");
  if (actor.profile.role === "admin" && target.orgId !== actor.profile.orgId) {
    throw new AppError("NOT_FOUND", "User not found.");
  }
  if (target.role === "app_admin" && actor.profile.role !== "app_admin") {
    throw new AppError("FORBIDDEN", "You do not have access to this.");
  }
  return target;
}

export async function registerOrganization(input: RegisterOrgInput) {
  const phone = normalizeIndianPhone(input.phone);
  if (!phone.ok) throw new AppError("VALIDATION", phone.error);
  const username = normalizeUsername(input.username);
  const preset = input.preset as LabelPresetId;
  const created = await createCredentialUser({
    username,
    password: input.password,
    name: input.fullName.trim(),
  });

  try {
    return await withSystem(async (tx) => {
      const [organization] = await tx
        .insert(organizations)
        .values({
          name: input.orgName.trim(),
          city: input.city.trim(),
          phone: phone.phone,
          status: "pending",
          plan: "free",
          labels: labelPresets[preset],
          consentNotice: DEFAULT_CONSENT_NOTICE,
          consentNoticeVersion: 1,
          whatsappTemplate: DEFAULT_WHATSAPP_TEMPLATE,
        })
        .returning();
      if (!organization) {
        throw new AppError("REGISTER_FAILED", "Could not register the organization.");
      }
      await tx.insert(profiles).values({
        userId: created.id,
        fullName: input.fullName.trim(),
        username,
        role: "admin",
        orgId: organization.id,
        isActive: true,
        mustChangePassword: false,
      });
      await writeAudit(tx, {
        actorUserId: created.id,
        orgId: organization.id,
        action: "org.registered",
        entityType: "organization",
        entityId: organization.id,
      });
      return organization;
    });
  } catch (error) {
    await deleteAuthUser(created.id);
    if (error instanceof AppError) throw error;
    throw new AppError("REGISTER_FAILED", "Could not register the organization.");
  }
}

export async function listOrganizations(
  session: AppSession,
  filters: { status?: OrgStatus; page?: number },
) {
  requireRole(session, ["app_admin"]);
  const page = Math.max(filters.page ?? 1, 1);
  return withTenant(session, async (tx) => {
    const where = filters.status ? eq(organizations.status, filters.status) : undefined;
    const [countRow] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(organizations)
      .where(where);
    const items = await tx
      .select()
      .from(organizations)
      .where(where)
      .orderBy(desc(organizations.createdAt))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE);
    const ids = items.map((item) => item.id);
    const admins = ids.length
      ? await tx
          .select()
          .from(profiles)
          .where(and(eq(profiles.role, "admin"), inArray(profiles.orgId, ids)))
      : [];
    return {
      page,
      pageCount: Math.max(1, Math.ceil((countRow?.count ?? 0) / PAGE_SIZE)),
      items: items.map((item) => ({
        ...item,
        admins: admins
          .filter((admin) => admin.orgId === item.id)
          .map((admin) => ({
            userId: admin.userId,
            fullName: admin.fullName,
            username: admin.username,
            isActive: admin.isActive,
          })),
      })),
    };
  });
}

export async function setOrganizationStatus(
  session: AppSession,
  orgId: string,
  status: OrgStatus,
) {
  requireRole(session, ["app_admin"]);
  return withTenant(session, async (tx) => {
    const rows = await tx
      .update(organizations)
      .set({ status })
      .where(eq(organizations.id, orgId))
      .returning();
    const organization = rows[0];
    if (!organization) throw new AppError("NOT_FOUND", "Organization not found.");
    await writeAudit(tx, {
      actorUserId: session.userId,
      orgId,
      action: `org.status_${status}`,
      entityType: "organization",
      entityId: orgId,
    });
    return organization;
  });
}

export async function createOrgMember(
  session: AppSession,
  input: { orgId?: string; fullName: string; username: string; role: "admin" | "staff" },
) {
  if (session.profile.role === "staff") {
    throw new AppError("FORBIDDEN", "You do not have access to this.");
  }
  let orgId = input.orgId;
  if (session.profile.role === "admin") {
    requireApprovedOrg(session);
    orgId = session.profile.orgId ?? undefined;
  }
  if (!orgId) throw new AppError("VALIDATION", "Choose an organization.");
  if (input.role !== "admin" && input.role !== "staff") {
    throw new AppError("VALIDATION", "Choose a valid role.");
  }

  const org = await withSystem(async (tx) => {
    const rows = await tx
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.id, orgId))
      .limit(1);
    return rows[0] ?? null;
  });
  if (!org) throw new AppError("NOT_FOUND", "Organization not found.");

  const username = normalizeUsername(input.username);
  const temporaryPassword = generateTemporaryPassword();
  const created = await createCredentialUser({
    username,
    password: temporaryPassword,
    name: input.fullName.trim(),
  });

  try {
    await withTenant(session, async (tx) => {
      await tx.insert(profiles).values({
        userId: created.id,
        fullName: input.fullName.trim(),
        username,
        role: input.role,
        orgId,
        isActive: true,
        mustChangePassword: true,
      });
      await writeAudit(tx, {
        actorUserId: session.userId,
        orgId,
        action: "user.created",
        entityType: "profile",
        entityId: created.id,
      });
    });
  } catch (error) {
    await deleteAuthUser(created.id);
    if (error instanceof AppError) throw error;
    throw new AppError("CREATE_FAILED", "Could not add that user.");
  }

  return { userId: created.id, username, temporaryPassword };
}

export async function setUserActive(session: AppSession, userId: string, isActive: boolean) {
  requireRole(session, ["app_admin", "admin"]);
  if (session.profile.role === "admin") requireApprovedOrg(session);
  if (!isActive && session.userId === userId) {
    throw new AppError("FORBIDDEN", "You cannot deactivate your own account.");
  }

  await withTenant(session, async (tx) => {
    const target = await loadTarget(tx, session, userId);
    if (!isActive) await assertCanRemoveAdmin(tx, target);
    await tx.update(profiles).set({ isActive }).where(eq(profiles.userId, userId));
    await writeAudit(tx, {
      actorUserId: session.userId,
      orgId: target.orgId,
      action: isActive ? "user.reactivated" : "user.deactivated",
      entityType: "profile",
      entityId: userId,
    });
  });

  if (!isActive) await deleteUserSessions(userId);
}

export async function setUserRole(
  session: AppSession,
  userId: string,
  role: "admin" | "staff",
) {
  requireRole(session, ["app_admin", "admin"]);
  if (session.profile.role === "admin") requireApprovedOrg(session);
  await withTenant(session, async (tx) => {
    const target = await loadTarget(tx, session, userId);
    if (target.role === "admin" && role !== "admin") {
      await assertCanRemoveAdmin(tx, target);
    }
    await tx.update(profiles).set({ role }).where(eq(profiles.userId, userId));
    await writeAudit(tx, {
      actorUserId: session.userId,
      orgId: target.orgId,
      action: "user.role_changed",
      entityType: "profile",
      entityId: userId,
    });
  });
}

export async function resetUserPassword(session: AppSession, userId: string) {
  requireRole(session, ["app_admin", "admin"]);
  if (session.profile.role === "admin") requireApprovedOrg(session);
  if (session.userId === userId) {
    throw new AppError("FORBIDDEN", "Use change password for your own account.");
  }

  const target = await withTenant(session, async (tx) => loadTarget(tx, session, userId));
  if (target.role === "app_admin") {
    throw new AppError("FORBIDDEN", "You do not have access to this.");
  }

  const temporaryPassword = generateTemporaryPassword();
  await setCredentialPassword(userId, temporaryPassword);
  await withTenant(session, async (tx) => {
    await tx
      .update(profiles)
      .set({ mustChangePassword: true })
      .where(eq(profiles.userId, userId));
    await writeAudit(tx, {
      actorUserId: session.userId,
      orgId: target.orgId,
      action: "user.password_reset",
      entityType: "profile",
      entityId: userId,
    });
  });
  await deleteUserSessions(userId);
  return { temporaryPassword };
}

export async function clearMustChangePassword(userId: string) {
  await withSystem(async (tx) => {
    await tx
      .update(profiles)
      .set({ mustChangePassword: false })
      .where(eq(profiles.userId, userId));
  });
}
