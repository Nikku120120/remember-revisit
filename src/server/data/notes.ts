import { and, desc, eq } from "drizzle-orm";
import { requireApprovedOrg, requireRole } from "@/server/auth/permissions";
import type { AppSession } from "@/server/auth/types";
import { withTenant } from "@/server/db/tenant";
import { customerNotes } from "@/server/db/schema";
import { writeAudit } from "@/server/db/audit";
import { AppError } from "@/server/errors";

export async function listCustomerNotes(session: AppSession, customerId: string) {
  requireRole(session, ["admin"]);
  requireApprovedOrg(session);
  const orgId = session.profile.orgId;
  if (!orgId) throw new AppError("NO_ORG", "No organization.");

  return withTenant(session, async (tx) => {
    return tx
      .select({
        id: customerNotes.id,
        body: customerNotes.body,
        createdAt: customerNotes.createdAt,
        authorId: customerNotes.authorId,
      })
      .from(customerNotes)
      .where(and(eq(customerNotes.orgId, orgId), eq(customerNotes.customerId, customerId)))
      .orderBy(desc(customerNotes.createdAt));
  });
}

export async function addCustomerNote(
  session: AppSession,
  customerId: string,
  body: string,
): Promise<{ id: string }> {
  requireRole(session, ["admin"]);
  requireApprovedOrg(session);
  const orgId = session.profile.orgId;
  if (!orgId) throw new AppError("NO_ORG", "No organization.");

  return withTenant(session, async (tx) => {
    const rows = await tx
      .insert(customerNotes)
      .values({
        orgId,
        customerId,
        authorId: session.userId,
        body,
      })
      .returning({ id: customerNotes.id });
    const id = rows[0]?.id;
    if (!id) throw new Error("CREATE_FAILED");
    await writeAudit(tx, {
      actorUserId: session.userId,
      orgId,
      action: "note.create",
      entityType: "customer_note",
      entityId: id,
    });
    return { id };
  });
}