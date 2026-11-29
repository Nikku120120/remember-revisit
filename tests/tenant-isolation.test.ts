import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  createCustomer,
  getCustomerById,
  listCustomers,
} from "@/server/data/customers";
import { addCustomerNote, listCustomerNotes } from "@/server/data/notes";
import { customers } from "@/server/db/schema";
import { getDb } from "@/server/db/client";
import { withTenant } from "@/server/db/tenant";
import { createOrg, nextPhone } from "./helpers";

describe("tenant isolation", () => {
  it("keeps one organization from reading or writing another", async () => {
    const orgA = await createOrg("approved");
    const orgB = await createOrg("approved");
    const created = await createCustomer(orgA.adminSession, {
      phone: "98765 43210",
      fullName: "Asha Rao",
    });

    expect(await getCustomerById(orgB.adminSession, created.id)).toBeNull();
    const listed = await listCustomers(orgB.adminSession);
    expect(listed.items.some((item) => item.id === created.id)).toBe(false);

    const onlyB = await createCustomer(orgB.adminSession, {
      phone: nextPhone(),
      fullName: "Org B only",
    });
    expect(await getCustomerById(orgA.adminSession, onlyB.id)).toBeNull();

    await expect(
      withTenant(orgA.adminSession, (tx) =>
        tx
          .insert(customers)
          .values({
            orgId: orgB.organization.id,
            phone: nextPhone(),
            fullName: "Should fail",
            createdBy: orgA.adminSession.userId,
          })
          .returning(),
      ),
    ).rejects.toThrow();
  });

  it("returns no tenant rows when the role is set without an organization", async () => {
    const orgA = await createOrg("approved");
    await createCustomer(orgA.adminSession, {
      phone: "9000000001",
      fullName: "Hidden",
    });
    const rows = await getDb().transaction(async (tx) => {
      await tx.execute(sql.raw(`SET LOCAL ROLE app_rls`));
      return tx.select().from(customers);
    });
    expect(rows).toHaveLength(0);
  });

  it("hides notes from staff and from another organization", async () => {
    const orgA = await createOrg("approved");
    const orgB = await createOrg("approved");
    const customer = await createCustomer(orgA.adminSession, {
      phone: "9000000002",
      fullName: "Meera",
    });
    await addCustomerNote(orgA.adminSession, customer.id, "Likes evening visits");

    await expect(listCustomerNotes(orgA.staffSession, customer.id)).rejects.toThrow(
      /access/i,
    );
    const crossOrg = await listCustomerNotes(orgB.adminSession, customer.id);
    expect(crossOrg).toHaveLength(0);
    const notes = await listCustomerNotes(orgA.adminSession, customer.id);
    expect(notes.map((note) => note.body)).toEqual(["Likes evening visits"]);
  });
});