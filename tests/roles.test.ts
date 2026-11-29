import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createCustomer } from "@/server/data/customers";
import {
  createOrgMember,
  setUserActive,
  setUserRole,
} from "@/server/data/members";
import { loginWithPassword } from "@/server/auth/login";
import { getDb } from "@/server/db/client";
import { session } from "@/server/db/schema";
import { createAppAdmin, createOrg, nextPhone } from "./helpers";

describe("roles, approval, and login", () => {
  it("blocks writes from a pending organization", async () => {
    const pending = await createOrg("pending");
    await expect(
      createCustomer(pending.adminSession, { phone: nextPhone(), fullName: "Pending Person" }),
    ).rejects.toThrow(/not approved/i);
    await expect(
      createOrgMember(pending.adminSession, {
        fullName: "Extra Admin",
        username: `extra${nextPhone()}`,
        role: "admin",
      }),
    ).rejects.toThrow(/not approved/i);
  });

  it("refuses to remove or demote the last active admin", async () => {
    const owner = await createAppAdmin();
    const org = await createOrg("approved");

    await expect(setUserActive(owner.session, org.adminSession.userId, false)).rejects.toThrow(/last active admin/i);
    await expect(setUserRole(owner.session, org.adminSession.userId, "staff")).rejects.toThrow(/last active admin/i);

    const second = await createOrgMember(owner.session, {
      orgId: org.organization.id,
      fullName: "Second Admin",
      username: `second${nextPhone()}`,
      role: "admin",
    });
    await setUserActive(owner.session, org.adminSession.userId, false);
    await expect(setUserRole(owner.session, second.userId, "staff")).rejects.toThrow(/last active admin/i);
  });

  it("does not leave a session for a deactivated user", async () => {
    const owner = await createAppAdmin();
    const org = await createOrg("approved");
    const headers = new Headers({ origin: "http://localhost:3000" });

    await loginWithPassword(org.staffSession.profile.username, org.password, headers);
    const before = await getDb()
      .select()
      .from(session)
      .where(eq(session.userId, org.staffSession.userId));
    expect(before.length).toBeGreaterThan(0);

    await setUserActive(owner.session, org.staffSession.userId, false);
    const afterDeactivate = await getDb()
      .select()
      .from(session)
      .where(eq(session.userId, org.staffSession.userId));
    expect(afterDeactivate).toHaveLength(0);

    await expect(
      loginWithPassword(org.staffSession.profile.username, org.password, headers),
    ).rejects.toThrow(/incorrect/i);
    const afterLogin = await getDb()
      .select()
      .from(session)
      .where(eq(session.userId, org.staffSession.userId));
    expect(afterLogin).toHaveLength(0);
  });
});
