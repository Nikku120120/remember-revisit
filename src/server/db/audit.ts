import type { TenantTx } from "./tenant";
import { auditLog } from "./schema";

export async function writeAudit(
  tx: TenantTx,
  entry: {
    actorUserId: string;
    orgId: string | null;
    action: string;
    entityType: string;
    entityId: string;
  },
) {
  await tx.insert(auditLog).values(entry);
}
