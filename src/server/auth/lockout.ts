import { eq } from "drizzle-orm";
import { LOCKOUT_MINUTES, LOCKOUT_THRESHOLD } from "@/lib/defaults";
import { getDb } from "@/server/db/client";
import { loginLockouts } from "@/server/db/schema";
import { AppError } from "@/server/errors";

async function findLock(username: string) {
  const rows = await getDb()
    .select()
    .from(loginLockouts)
    .where(eq(loginLockouts.username, username))
    .limit(1);
  return rows[0] ?? null;
}

export async function assertLoginAllowed(username: string) {
  const row = await findLock(username);
  if (row?.lockedUntil && row.lockedUntil.getTime() > Date.now()) {
    throw new AppError(
      "LOCKED",
      "Too many attempts. Try again in a few minutes.",
    );
  }
}

export async function recordLoginFailure(username: string) {
  const row = await findLock(username);
  const expired = Boolean(row?.lockedUntil && row.lockedUntil.getTime() <= Date.now());
  const failedCount = !row || expired ? 1 : row.failedCount + 1;
  const lockedUntil =
    failedCount >= LOCKOUT_THRESHOLD
      ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
      : null;
  await getDb()
    .insert(loginLockouts)
    .values({ username, failedCount, lockedUntil })
    .onConflictDoUpdate({
      target: loginLockouts.username,
      set: { failedCount, lockedUntil },
    });
}

export async function clearLoginFailures(username: string) {
  await getDb().delete(loginLockouts).where(eq(loginLockouts.username, username));
}
