import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { deleteUserSessions } from "./credentials";
import { getAuth } from "./index";
import {
  requireApprovedOrg,
  requireRole,
  pathFor,
} from "./permissions";
import { loadAppSession } from "./session";
import type { AppSession } from "./types";

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: string,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

export async function getOptionalSession(): Promise<AppSession | null> {
  const result = await getAuth().api.getSession({ headers: await headers() });
  if (!result?.user.id) return null;
  const appSession = await loadAppSession(result.user.id);
  if (!appSession) {
    await deleteUserSessions(result.user.id);
    return null;
  }
  return appSession;
}

export async function requireSession(): Promise<AppSession> {
  const session = await getOptionalSession();
  if (!session) {
    throw new AuthError("Not signed in", "UNAUTHORIZED");
  }
  return session;
}

export async function requireSessionPage(): Promise<AppSession> {
  const session = await getOptionalSession();
  if (!session) redirect("/login");
  return session;
}

export async function requireAppAdminPage(): Promise<AppSession> {
  const session = await requireSessionPage();
  if (session.profile.role !== "app_admin") redirect("/home");
  return session;
}

export { requireRole, requireApprovedOrg, pathFor };