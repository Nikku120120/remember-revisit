import { passwordSchema, usernameSchema } from "../src/lib/validators";
import { createCredentialUser } from "../src/server/auth/credentials";
import { withSystem } from "../src/server/db/tenant";
import { profiles } from "../src/server/db/schema";
import { normalizeUsername } from "../src/lib/username";
import "./load-env";

async function main() {
  const username = process.env.APP_ADMIN_USERNAME ?? "";
  const password = process.env.APP_ADMIN_PASSWORD ?? "";
  const parsedName = usernameSchema.safeParse(username);
  const parsedPassword = passwordSchema.safeParse(password);
  if (!parsedName.success || !parsedPassword.success) {
    throw new Error(
      "Set APP_ADMIN_USERNAME and APP_ADMIN_PASSWORD. The password must be at least 10 characters.",
    );
  }

  const normalized = normalizeUsername(parsedName.data);
  const existing = await withSystem(async (tx) => {
    const { eq } = await import("drizzle-orm");
    const rows = await tx
      .select({ userId: profiles.userId })
      .from(profiles)
      .where(eq(profiles.username, normalized))
      .limit(1);
    return rows[0] ?? null;
  });
  if (existing) {
    console.log(`App admin "${normalized}" already exists.`);
    return;
  }

  const created = await createCredentialUser({
    username: normalized,
    password: parsedPassword.data,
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
  console.log(`Created app admin "${created.username}".`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
