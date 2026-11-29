import { eq } from "drizzle-orm";
import { resolveLabels } from "@/lib/labels";
import { withSystem } from "@/server/db/tenant";
import { organizations, profiles, type Organization, type Profile } from "@/server/db/schema";
import type { AppSession } from "./types";

export function toAppSession(profile: Profile, org: Organization | null): AppSession {
  return {
    userId: profile.userId,
    profile: {
      fullName: profile.fullName,
      username: profile.username,
      phone: profile.phone,
      role: profile.role,
      orgId: profile.orgId,
      isActive: profile.isActive,
      mustChangePassword: profile.mustChangePassword,
    },
    org: org
      ? {
          id: org.id,
          name: org.name,
          city: org.city,
          phone: org.phone,
          status: org.status,
          plan: org.plan,
          labels: resolveLabels(org.labels),
        }
      : null,
  };
}

export async function findProfileByUsername(username: string) {
  return withSystem(async (tx) => {
    const rows = await tx
      .select()
      .from(profiles)
      .where(eq(profiles.username, username))
      .limit(1);
    return rows[0] ?? null;
  });
}

export async function loadAppSession(userId: string): Promise<AppSession | null> {
  return withSystem(async (tx) => {
    const rows = await tx
      .select()
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1);
    const profile = rows[0];
    if (!profile?.isActive) return null;
    if (!profile.orgId) return toAppSession(profile, null);
    const orgs = await tx
      .select()
      .from(organizations)
      .where(eq(organizations.id, profile.orgId))
      .limit(1);
    return toAppSession(profile, orgs[0] ?? null);
  });
}
