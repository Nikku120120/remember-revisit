import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { PAGE_SIZE } from "@/lib/defaults";
import { normalizeIndianPhone } from "@/lib/phone";
import { requireApprovedOrg, requireRole } from "@/server/auth/permissions";
import type { AppSession } from "@/server/auth/types";
import { withTenant } from "@/server/db/tenant";
import { customers } from "@/server/db/schema";
import { writeAudit } from "@/server/db/audit";
import { AppError } from "@/server/errors";

export async function createCustomer(
  session: AppSession,
  input: { phone: string; fullName: string },
): Promise<{ id: string }> {
  requireRole(session, ["admin", "staff"]);
  requireApprovedOrg(session);
  const orgId = session.profile.orgId;
  if (!orgId) throw new AppError("NO_ORG", "No organization.");
  const phone = normalizeIndianPhone(input.phone);
  if (!phone.ok) throw new AppError("VALIDATION", phone.error);
  const fullName = input.fullName.trim();
  if (fullName.length < 2) throw new AppError("VALIDATION", "Enter the name.");

  try {
    return await withTenant(session, async (tx) => {
      const rows = await tx
        .insert(customers)
        .values({
          orgId,
          phone: phone.phone,
          fullName,
          createdBy: session.userId,
          consentStatus: "pending",
        })
        .returning({ id: customers.id });
      const id = rows[0]?.id;
      if (!id) throw new AppError("CREATE_FAILED", "Could not save that record.");
      await writeAudit(tx, {
        actorUserId: session.userId,
        orgId,
        action: "customer.created",
        entityType: "customer",
        entityId: id,
      });
      return { id };
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error instanceof Error && /unique|duplicate/i.test(error.message)) {
      throw new AppError("DUPLICATE", "A record with this phone number already exists.");
    }
    throw error;
  }
}

export async function listCustomers(session: AppSession, page = 1) {
  requireRole(session, ["admin", "staff"]);
  requireApprovedOrg(session);
  const orgId = session.profile.orgId;
  if (!orgId) throw new AppError("NO_ORG", "No organization.");
  const current = Math.max(page, 1);

  return withTenant(session, async (tx) => {
    const where = and(eq(customers.orgId, orgId), isNull(customers.deletedAt));
    const [countRow] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(customers)
      .where(where);
    const items = await tx
      .select({
        id: customers.id,
        phone: customers.phone,
        fullName: customers.fullName,
      })
      .from(customers)
      .where(where)
      .orderBy(desc(customers.createdAt))
      .limit(PAGE_SIZE)
      .offset((current - 1) * PAGE_SIZE);
    return {
      items,
      page: current,
      pageCount: Math.max(1, Math.ceil((countRow?.count ?? 0) / PAGE_SIZE)),
    };
  });
}

export async function getCustomerById(
  session: AppSession,
  customerId: string,
): Promise<{ id: string; phone: string; fullName: string; orgId: string } | null> {
  requireRole(session, ["admin", "staff", "app_admin"]);
  if (session.profile.role !== "app_admin") {
    requireApprovedOrg(session);
  }
  const orgId = session.profile.orgId;
  if (session.profile.role !== "app_admin" && !orgId) {
    throw new Error("NO_ORG");
  }

  return withTenant(session, async (tx) => {
    const scope =
      session.profile.role === "app_admin"
        ? and(eq(customers.id, customerId), isNull(customers.deletedAt))
        : and(
            eq(customers.id, customerId),
            eq(customers.orgId, orgId!),
            isNull(customers.deletedAt),
          );
    const rows = await tx
      .select({
        id: customers.id,
        phone: customers.phone,
        fullName: customers.fullName,
        orgId: customers.orgId,
      })
      .from(customers)
      .where(scope)
      .limit(1);
    return rows[0] ?? null;
  });
}