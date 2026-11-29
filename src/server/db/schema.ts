import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  time,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { OrgLabels } from "@/lib/labels";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" })
    .notNull()
    .defaultNow(),
};

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  username: text("username").unique(),
  ...timestamps,
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    ...timestamps,
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
      mode: "date",
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
      mode: "date",
    }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  ...timestamps,
});

export const orgStatusEnum = pgEnum("org_status", [
  "pending",
  "approved",
  "rejected",
  "suspended",
]);

export const userRoleEnum = pgEnum("user_role", ["app_admin", "admin", "staff"]);

export const consentStatusEnum = pgEnum("consent_status", [
  "granted",
  "declined",
  "pending",
]);

export const consentMethodEnum = pgEnum("consent_method", [
  "tap_on_device",
  "verbal_by_staff",
]);

export const consentGivenByEnum = pgEnum("consent_given_by", ["self", "guardian"]);

export const visitStatusEnum = pgEnum("visit_status", [
  "scheduled",
  "confirmed",
  "followup_not_done",
  "followup_done_awaiting_response",
  "completed",
  "cancelled",
  "no_show",
  "rescheduled",
]);

export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    city: text("city").notNull(),
    phone: text("phone").notNull(),
    status: orgStatusEnum("status").notNull().default("pending"),
    plan: text("plan").notNull().default("free"),
    labels: jsonb("labels").$type<OrgLabels>().notNull(),
    consentNotice: text("consent_notice").notNull(),
    consentNoticeVersion: integer("consent_notice_version").notNull().default(1),
    whatsappTemplate: text("whatsapp_template").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("organizations_status_idx").on(table.status)],
);

export const profiles = pgTable(
  "profiles",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    username: text("username").notNull().unique(),
    phone: text("phone"),
    role: userRoleEnum("role").notNull(),
    orgId: uuid("org_id").references(() => organizations.id, { onDelete: "restrict" }),
    isActive: boolean("is_active").notNull().default(true),
    mustChangePassword: boolean("must_change_password").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("profiles_org_id_idx").on(table.orgId)],
);

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    phone: text("phone").notNull(),
    fullName: text("full_name").notNull(),
    gender: text("gender"),
    dob: date("dob"),
    age: integer("age"),
    address: text("address"),
    consentStatus: consentStatusEnum("consent_status").notNull().default("pending"),
    consentAt: timestamp("consent_at", { withTimezone: true, mode: "date" }),
    consentMethod: consentMethodEnum("consent_method"),
    consentByUserId: text("consent_by_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    consentGivenBy: consentGivenByEnum("consent_given_by"),
    guardianName: text("guardian_name"),
    noticeVersion: integer("notice_version"),
    consentLanguage: text("consent_language"),
    consentWithdrawnAt: timestamp("consent_withdrawn_at", {
      withTimezone: true,
      mode: "date",
    }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    uniqueIndex("customers_org_phone_uidx").on(table.orgId, table.phone),
    index("customers_org_phone_idx").on(table.orgId, table.phone),
  ],
);

export const customerNotes = pgTable(
  "customer_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("customer_notes_customer_idx").on(table.customerId)],
);

export const visits = pgTable(
  "visits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    assignedTo: text("assigned_to").references(() => user.id, { onDelete: "set null" }),
    visitDate: date("visit_date").notNull(),
    visitTime: time("visit_time"),
    purpose: text("purpose"),
    status: visitStatusEnum("status").notNull().default("scheduled"),
    followupComment: text("followup_comment"),
    lastFollowupBy: text("last_followup_by").references(() => user.id, {
      onDelete: "set null",
    }),
    lastFollowupAt: timestamp("last_followup_at", { withTimezone: true, mode: "date" }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("visits_org_date_idx").on(table.orgId, table.visitDate),
    index("visits_org_status_idx").on(table.orgId, table.status),
  ],
);

export const followupLogs = pgTable(
  "followup_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    visitId: uuid("visit_id")
      .notNull()
      .references(() => visits.id, { onDelete: "cascade" }),
    staffId: text("staff_id").references(() => user.id, { onDelete: "set null" }),
    statusSet: visitStatusEnum("status_set").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("followup_logs_visit_idx").on(table.visitId)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id").references(() => organizations.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("audit_log_org_idx").on(table.orgId, table.createdAt)],
);

export const loginLockouts = pgTable("login_lockouts", {
  username: text("username").primaryKey(),
  failedCount: integer("failed_count").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true, mode: "date" }),
});

export const rateLimit = pgTable("rateLimit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: integer("last_request").notNull(),
});

export const authSchema = {
  user,
  session,
  account,
  verification,
  rateLimit,
};

export type Organization = typeof organizations.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type OrgStatus = (typeof orgStatusEnum.enumValues)[number];
export type UserRole = (typeof userRoleEnum.enumValues)[number];
