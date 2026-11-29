import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { sql } from "drizzle-orm";
import * as schema from "../src/server/db/schema";
import { getDb, setDatabaseForTests } from "../src/server/db/client";
import { splitSql } from "../src/server/db/sql";

process.env.BETTER_AUTH_SECRET = "test-secret-test-secret-test-secret-32";
process.env.APP_URL = "http://localhost:3000";

const client = new PGlite();
const migration = readFileSync(path.join(process.cwd(), "drizzle/0000_init.sql"), "utf8");
for (const statement of splitSql(migration)) {
  await client.exec(statement);
}

setDatabaseForTests(drizzle(client, { schema }) as never);

beforeEach(async () => {
  await getDb().execute(sql.raw(`
    TRUNCATE TABLE
      login_lockouts,
      "user",
      organizations
    RESTART IDENTITY CASCADE
  `));
});
