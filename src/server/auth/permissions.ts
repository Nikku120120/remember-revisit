import { AppError } from "@/server/errors";
import type { AppSession, Role } from "./types";

export function requireRole(session: AppSession, roles: Role[]) {
  if (!roles.includes(session.profile.role)) {
    throw new AppError("FORBIDDEN", "You do not have access to this.");
  }
}

export function requireApprovedOrg(session: AppSession) {
  if (session.profile.role === "app_admin") return;
  if (session.org?.status !== "approved") {
    throw new AppError(
      "ORG_NOT_APPROVED",
      "This organization is not approved yet.",
    );
  }
}

export function pathFor(session: AppSession) {
  if (session.profile.mustChangePassword) return "/change-password";
  if (session.profile.role === "app_admin") return "/admin";
  if (session.org?.status !== "approved") return "/status";
  return "/home";
}
