import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { neonConfig, Pool } from "@neondatabase/serverless";
import ws from "ws";
import { splitSql } from "../src/server/db/sql";
import "./load-env";

neonConfig.webSocketConstructor = ws;

async function main() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL_UNPOOLED or DATABASE_URL is not set (run `neon deploy` or `neon env pull`).",
    );
  }
  const pool = new Pool({ connectionString });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
  const directory = path.join(process.cwd(), "drizzle");
  const files = readdirSync(directory)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  try {
    for (const file of files) {
      const applied = await pool.query("select 1 from schema_migrations where id = $1", [file]);
      if (applied.rowCount) continue;
      const statements = splitSql(readFileSync(path.join(directory, file), "utf8"));
      for (const statement of statements) {
        await pool.query(statement);
      }
      await pool.query("insert into schema_migrations (id) values ($1)", [file]);
      console.log(`Applied ${file}`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
