import { headers } from "next/headers";
import { normalizeUsername, placeholderEmail } from "@/lib/username";
import { AppError } from "@/server/errors";
import { getAuth } from "./index";
import {
  assertLoginAllowed,
  clearLoginFailures,
  recordLoginFailure,
} from "./lockout";
import { deleteUserSessions, verifyCredentialPassword } from "./credentials";
import { findProfileByUsername, loadAppSession } from "./session";

export async function incomingHeaders() {
  const incoming = await headers();
  const next = new Headers(incoming);
  if (!next.get("origin")) {
    next.set("origin", process.env.APP_URL ?? "http://localhost:3000");
  }
  return next;
}

export async function loginWithPassword(
  usernameInput: string,
  password: string,
  requestHeaders: Headers,
) {
  const username = normalizeUsername(usernameInput);
  await assertLoginAllowed(username);
  const profile = await findProfileByUsername(username);

  if (!profile?.isActive) {
    if (profile) {
      const matches = await verifyCredentialPassword(profile.userId, password);
      if (!matches) await recordLoginFailure(username);
      await deleteUserSessions(profile.userId);
    } else {
      const ctx = await getAuth().$context;
      await ctx.password.hash(password);
      await recordLoginFailure(username);
    }
    throw new AppError("INVALID_LOGIN", "Username or password is incorrect.");
  }

  const headersWithOrigin = new Headers(requestHeaders);
  if (!headersWithOrigin.get("origin")) {
    headersWithOrigin.set("origin", process.env.APP_URL ?? "http://localhost:3000");
  }

  try {
    await getAuth().api.signInEmail({
      body: { email: placeholderEmail(username), password },
      headers: headersWithOrigin,
    });
  } catch {
    await recordLoginFailure(username);
    await deleteUserSessions(profile.userId);
    throw new AppError("INVALID_LOGIN", "Username or password is incorrect.");
  }

  const session = await loadAppSession(profile.userId);
  if (!session) {
    await deleteUserSessions(profile.userId);
    throw new AppError("INVALID_LOGIN", "Username or password is incorrect.");
  }
  await clearLoginFailures(username);
  return session;
}
