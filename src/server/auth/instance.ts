import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { authSchema, profiles, session as sessionTable } from "@/server/db/schema";
import { withSystem } from "@/server/db/tenant";

const appUrl = process.env.APP_URL ?? "http://localhost:3000";

function createAuth() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET is not set.");
  }

  return betterAuth({
    appName: "Remember & Revisit",
    baseURL: appUrl,
    secret,
    trustedOrigins: [appUrl],
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: authSchema,
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      requireEmailVerification: false,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 30,
      customRules: {
        "/sign-in/username": { window: 60, max: 10 },
      },
    },
    advanced: {
      useSecureCookies: process.env.NODE_ENV === "production",
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      },
    },
    disabledPaths: [
      "/sign-up/email",
      "/forget-password",
      "/request-password-reset",
      "/reset-password",
      "/is-username-available",
    ],
    databaseHooks: {
      session: {
        create: {
          before: async (sessionData) => {
            const userId = sessionData.userId;
            const profile = await withSystem(async (tx) => {
              const rows = await tx
                .select({ isActive: profiles.isActive })
                .from(profiles)
                .where(eq(profiles.userId, userId))
                .limit(1);
              return rows[0] ?? null;
            });
            if (!profile?.isActive) {
              await getDb()
                .delete(sessionTable)
                .where(eq(sessionTable.userId, userId));
              return false;
            }
          },
        },
      },
    },
    plugins: [
      username({
        displayUsername: false,
        minUsernameLength: 3,
        maxUsernameLength: 30,
      }),
      nextCookies(),
    ],
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth(): ReturnType<typeof createAuth> {
  if (!auth) auth = createAuth();
  return auth;
}