import { sql, type ExtractTablesWithRelations } from "drizzle-orm";
import type { PgTransaction } from "drizzle-orm/pg-core";
import type { NeonQueryResultHKT } from "drizzle-orm/neon-serverless";
import type { AppSession } from "@/server/auth/types";
import { getDb } from "./client";
import type * as schema from "./schema";

export type TenantTx = PgTransaction<
  NeonQueryResultHKT,
  typeof schema,
  ExtractTablesWithRelations<typeof schema>
>;

async function applyScope(tx: TenantTx, orgId: string, role: string) {
  await tx.execute(sql`select set_config('app.org_id', ${orgId}, true)`);
  await tx.execute(sql`select set_config('app.role', ${role}, true)`);
  await tx.execute(sql.raw(`SET LOCAL ROLE app_rls`));
}

export async function withTenant<T>(
  session: AppSession,
  fn: (tx: TenantTx) => Promise<T>,
): Promise<T> {
  return getDb().transaction(async (tx) => {
    const scoped = tx as unknown as TenantTx;
    await applyScope(
      scoped,
      session.profile.orgId ?? "",
      session.profile.role,
    );
    return fn(scoped);
  });
}

export async function withSystem<T>(fn: (tx: TenantTx) => Promise<T>): Promise<T> {
  return getDb().transaction(async (tx) => {
    const scoped = tx as unknown as TenantTx;
    await applyScope(scoped, "", "app_admin");
    return fn(scoped);
  });
}