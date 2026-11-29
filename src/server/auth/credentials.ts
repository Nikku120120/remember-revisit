import { eq } from "drizzle-orm";
import { normalizeUsername, placeholderEmail } from "@/lib/username";
import { getDb } from "@/server/db/client";
import { account, session, user } from "@/server/db/schema";
import { AppError } from "@/server/errors";
import { getAuth } from "./index";

export async function createCredentialUser(input: {
  username: string;
  password: string;
  name: string;
}) {
  const username = normalizeUsername(input.username);
  const email = placeholderEmail(username);
  const db = getDb();
  const existing = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.username, username))
    .limit(1);
  if (existing[0]) {
    throw new AppError("USERNAME_TAKEN", "That username is already taken.");
  }

  const ctx = await getAuth().$context;
  const hash = await ctx.password.hash(input.password);
  let createdId = "";
  try {
    const created = await ctx.internalAdapter.createUser(
      {
        email,
        name: input.name,
        username,
        emailVerified: true,
      },
      { method: "email-password" },
    );
    if (!created?.id) {
      throw new AppError("CREATE_FAILED", "Could not create the account.");
    }
    createdId = created.id;
    await db
      .update(user)
      .set({ username, emailVerified: true, email, updatedAt: new Date() })
      .where(eq(user.id, created.id));
    await ctx.internalAdapter.linkAccount({
      userId: created.id,
      providerId: "credential",
      accountId: created.id,
      password: hash,
    });
  } catch (error) {
    if (createdId) await deleteAuthUser(createdId);
    if (error instanceof AppError) throw error;
    throw new AppError("USERNAME_TAKEN", "That username is already taken.");
  }

  return { id: createdId, username };
}

export async function setCredentialPassword(userId: string, password: string) {
  const ctx = await getAuth().$context;
  const hash = await ctx.password.hash(password);
  const db = getDb();
  const rows = await db.select().from(account).where(eq(account.userId, userId));
  const credential = rows.find((row) => row.providerId === "credential");
  if (!credential) throw new AppError("NOT_FOUND", "Account not found.");
  await db
    .update(account)
    .set({ password: hash, updatedAt: new Date() })
    .where(eq(account.id, credential.id));
}

export async function verifyCredentialPassword(userId: string, password: string) {
  const ctx = await getAuth().$context;
  const db = getDb();
  const rows = await db.select().from(account).where(eq(account.userId, userId));
  const credential = rows.find((row) => row.providerId === "credential");
  if (!credential?.password) return false;
  return ctx.password.verify({ hash: credential.password, password });
}

export async function deleteAuthUser(userId: string) {
  await getDb().delete(user).where(eq(user.id, userId));
}

export async function deleteUserSessions(userId: string) {
  await getDb().delete(session).where(eq(session.userId, userId));
}
