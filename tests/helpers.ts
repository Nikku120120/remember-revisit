import { eq } from "drizzle-orm";
import { labelPresets } from "@/lib/labels";
import { DEFAULT_CONSENT_NOTICE, DEFAULT_WHATSAPP_TEMPLATE } from "@/lib/defaults";
import { createCredentialUser } from "@/server/auth/credentials";
import type { AppSession } from "@/server/auth/types";
import { organizations, profiles, type OrgStatus } from "@/server/db/schema";
import { withSystem } from "@/server/db/tenant";

const password = "password1234";
let counter = 8000000000;

function unique(prefix: string) {
  counter += 1;
  return `${prefix}${counter.toString(36)}`;
}

export function nextPhone() {
  counter += 1;
  return String(counter).slice(0, 10);
}

export async function createAppAdmin() {
  const username = unique("owner");
  const created = await createCredentialUser({
    username,
    password,
    name: "Platform owner",
  });
  await withSystem(async (tx) => {
    await tx.insert(profiles).values({
      userId: created.id,
      fullName: "Platform owner",
      username: created.username,
      role: "app_admin",
      orgId: null,
      isActive: true,
      mustChangePassword: false,
    });
  });
  const session: AppSession = {
    userId: created.id,
    profile: {
      fullName: "Platform owner",
      username: created.username,
      phone: null,
      role: "app_admin",
      orgId: null,
      isActive: true,
      mustChangePassword: false,
    },
    org: null,
  };
  return { session, password, username: created.username };
}

export async function createOrg(status: OrgStatus) {
  const adminUsername = unique("admin");
  const staffUsername = unique("staff");
  const admin = await createCredentialUser({
    username: adminUsername,
    password,
    name: "Org Admin",
  });
  const staff = await createCredentialUser({
    username: staffUsername,
    password,
    name: "Org Staff",
  });
  const phone = nextPhone();
  const organization = await withSystem(async (tx) => {
    const [org] = await tx
      .insert(organizations)
      .values({
        name: `Org ${adminUsername}`,
        city: "Hyderabad",
        phone,
        status,
        plan: "free",
        labels: labelPresets.generic,
        consentNotice: DEFAULT_CONSENT_NOTICE,
        consentNoticeVersion: 1,
        whatsappTemplate: DEFAULT_WHATSAPP_TEMPLATE,
      })
      .returning();
    if (!org) throw new Error("org missing");
    await tx.insert(profiles).values([
      {
        userId: admin.id,
        fullName: "Org Admin",
        username: admin.username,
        role: "admin",
        orgId: org.id,
        isActive: true,
        mustChangePassword: false,
      },
      {
        userId: staff.id,
        fullName: "Org Staff",
        username: staff.username,
        role: "staff",
        orgId: org.id,
        isActive: true,
        mustChangePassword: false,
      },
    ]);
    return org;
  });

  const adminSession: AppSession = {
    userId: admin.id,
    profile: {
      fullName: "Org Admin",
      username: admin.username,
      phone: null,
      role: "admin",
      orgId: organization.id,
      isActive: true,
      mustChangePassword: false,
    },
    org: {
      id: organization.id,
      name: organization.name,
      city: organization.city,
      phone: organization.phone,
      status: organization.status,
      plan: organization.plan,
      labels: labelPresets.generic,
    },
  };
  const staffSession: AppSession = {
    ...adminSession,
    userId: staff.id,
    profile: {
      ...adminSession.profile,
      fullName: "Org Staff",
      username: staff.username,
      role: "staff",
    },
  };
  return { organization, adminSession, staffSession, password, adminUsername: admin.username, staffUsername: staff.username };
}

export async function profileByUsername(username: string) {
  return withSystem(async (tx) => {
    const rows = await tx.select().from(profiles).where(eq(profiles.username, username)).limit(1);
    return rows[0] ?? null;
  });
}
