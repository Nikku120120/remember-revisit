import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle, type NeonDatabase } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "./schema";

neonConfig.webSocketConstructor = ws;

export type Database = NeonDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  pool?: Pool;
  database?: Database;
};

let testDatabase: Database | null = null;

export function setDatabaseForTests(database: Database) {
  testDatabase = database;
}

export function getDb(): Database {
  if (testDatabase) return testDatabase;
  if (globalForDb.database) return globalForDb.database;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and add the Neon pooled connection string.",
    );
  }
  const pool = globalForDb.pool ?? new Pool({ connectionString });
  globalForDb.pool = pool;
  const database = drizzle(pool, { schema });
  globalForDb.database = database;
  return database;
}
