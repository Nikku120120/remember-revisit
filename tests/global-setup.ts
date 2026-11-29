import "dotenv/config";

export default async function globalSetup() {
  if (!process.env.DATABASE_URL) {
    console.warn("DATABASE_URL not set — integration tests will be skipped.");
    return;
  }
  if (!process.env.BETTER_AUTH_SECRET) {
    process.env.BETTER_AUTH_SECRET = "test-secret-min-32-characters-long!!";
  }
  if (!process.env.APP_URL) {
    process.env.APP_URL = "http://localhost:3000";
  }
}