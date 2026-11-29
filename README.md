# Remember

A mobile-first prototype for small businesses that want to remember their customers and track the next visit. Phase 1 covers the foundation: organization registration, username and password sign-in, platform approval, and tenant isolation. Customer search, consent, follow-ups, and the team screen come in later phases.

There is no email anywhere in the product. Better Auth still requires an email column, so each account stores a non-deliverable placeholder, `{username}@users.invalid`. That value is never shown, sent, or used for recovery.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Drizzle ORM, Neon Postgres, Better Auth with the username plugin. The app talks to Postgres through the Neon WebSocket pool so a request can set transaction-local tenant scope.

## Environment

Copy the example file and fill it in:

```bash
cp .env.example .env.local
```

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string |
| `BETTER_AUTH_SECRET` | Long random string for session cookies |
| `APP_URL` | Public URL, for example `http://localhost:3000` |
| `APP_ADMIN_USERNAME` | Platform owner username, used only by the seed script |
| `APP_ADMIN_PASSWORD` | Platform owner password, at least 10 characters |

## Neon

**CLI (linked project):** After `neon login`, run `neon deploy` in the repo root. That pulls `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct) into `.env.local`. The app and Drizzle pool use the pooled URL; `npm run db:migrate` uses the direct URL when present.

**Manual:** Create a project on the Neon free plan, use the smallest compute tier, and paste the **pooled** string (`-pooler` host) into `DATABASE_URL`.

The first request after idle can be slow. List screens use a skeleton instead of treating that delay as a failure.

Apply the SQL migration:

```bash
npm run db:migrate
```

`drizzle/0000_init.sql` is the migration. It creates the auth tables, the tenant tables, and row-level security. Do not regenerate it with `drizzle-kit generate`; that would drop the policies.

## Row-level security

Tenant tables use `FORCE ROW LEVEL SECURITY`. Every app query runs inside a transaction that sets `app.org_id` and `app.role`, then `SET LOCAL ROLE app_rls`. The `app_rls` role has no access to auth tables or password hashes. Notes are visible only when the role is `admin` and the organization matches. Auth tables are not under these policies, because Better Auth queries them directly.

If a pooled connection cannot keep `SET LOCAL` for the whole transaction, stop and treat that as a bug. The data layer still ignores any organization id sent by the client. Tests cover both layers.

## Platform owner

The platform owner is not created through sign-up.

```bash
npm run seed:admin
```

The script reads `APP_ADMIN_USERNAME` and `APP_ADMIN_PASSWORD`. Running it again does nothing if that username already exists. Sign in, then open Organizations to approve, reject, or suspend organizations.

## Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Accounts and passwords

- Usernames are unique across the app. Sign-in is username and password.
- Public sign-up is disabled. The only open registration is **Register your organization**, which creates a pending organization and its first admin.
- Sessions last 7 days, in an httpOnly cookie. The cookie is `secure` in production.
- Five failed sign-ins lock that username for 15 minutes.
- A deactivated user cannot keep or create a session.
- There is no self-service reset. An organization admin (later phase) or the platform owner sets a temporary password, shown once on screen, and hands it over in person or by phone. The person must choose a new password at the next sign-in.
- Before resetting a password, confirm who you are giving it to. The screen says this.
- The last active admin of an organization cannot be deactivated or demoted.
- Keep at least two admins. There is no email recovery if the only admin loses the password. The platform owner can still set a temporary password after confirming identity.

## What you can do in this phase

- Register an organization. It stays `pending` with `plan = free`.
- Sign in. A pending, rejected, or suspended organization sees only a status screen.
- As the platform owner, approve, reject, or suspend an organization, create an organization admin, and reset that admin's password.
- Change your own password.
- Approved organization users land on a home shell. Follow-ups and the customer list are present in the navigation and disabled until the next phase.

## Tests

```bash
npm test
```

Tests run against an in-process Postgres (PGlite) so they do not need Neon and do not truncate a real database. They check that one organization cannot read or write another's rows, that a query with the restricted role and no organization sees nothing, that staff cannot read notes, that a pending organization cannot create records or users, that the last admin cannot be removed, and that a deactivated user is left with no session.

## Deploy

Check Vercel's current terms before using the free Hobby plan for a commercial product. If Hobby does not allow it, host the same Next.js app on Cloudflare Pages.

Set the same environment variables on the host. `APP_URL` must be the public https URL so the session cookie is correct. Run `npm run db:migrate` against the Neon database before the first sign-in, then `npm run seed:admin` once.

## Phase 1 checklist

- Platform owner can approve a pending organization and that admin can then open Home.
- A pending admin who signs in sees only Awaiting approval.
- Resetting an admin password shows the temporary password once, and the next sign-in requires a new password.
- A deactivated user cannot sign in.
- `npm test` passes.
