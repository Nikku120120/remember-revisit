-- Auth tables stay outside row level security. Tenant tables use FORCE ROW
-- LEVEL SECURITY and the app_rls role, which is set for the current transaction
-- only after app.org_id and app.role are set.

CREATE ROLE app_rls NOINHERIT;

CREATE TABLE "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  email_verified boolean NOT NULL DEFAULT false,
  image text,
  username text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE session (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX session_user_id_idx ON session (user_id);

CREATE TABLE account (
  id text PRIMARY KEY,
  account_id text NOT NULL,
  provider_id text NOT NULL,
  user_id text NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  access_token text,
  refresh_token text,
  id_token text,
  access_token_expires_at timestamptz,
  refresh_token_expires_at timestamptz,
  scope text,
  password text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX account_user_id_idx ON account (user_id);

CREATE TABLE verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TYPE org_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');
CREATE TYPE user_role AS ENUM ('app_admin', 'admin', 'staff');
CREATE TYPE consent_status AS ENUM ('granted', 'declined', 'pending');
CREATE TYPE consent_method AS ENUM ('tap_on_device', 'verbal_by_staff');
CREATE TYPE consent_given_by AS ENUM ('self', 'guardian');
CREATE TYPE visit_status AS ENUM (
  'scheduled',
  'confirmed',
  'followup_not_done',
  'followup_done_awaiting_response',
  'completed',
  'cancelled',
  'no_show',
  'rescheduled'
);

CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL,
  phone text NOT NULL,
  status org_status NOT NULL DEFAULT 'pending',
  plan text NOT NULL DEFAULT 'free',
  labels jsonb NOT NULL,
  consent_notice text NOT NULL,
  consent_notice_version integer NOT NULL DEFAULT 1,
  whatsapp_template text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX organizations_status_idx ON organizations (status);

CREATE TABLE profiles (
  user_id text PRIMARY KEY REFERENCES "user" (id) ON DELETE CASCADE,
  full_name text NOT NULL,
  username text NOT NULL UNIQUE,
  phone text,
  role user_role NOT NULL,
  org_id uuid REFERENCES organizations (id) ON DELETE RESTRICT,
  is_active boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX profiles_org_id_idx ON profiles (org_id);

CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  phone text NOT NULL,
  full_name text NOT NULL,
  gender text,
  dob date,
  age integer,
  address text,
  consent_status consent_status NOT NULL DEFAULT 'pending',
  consent_at timestamptz,
  consent_method consent_method,
  consent_by_user_id text REFERENCES "user" (id) ON DELETE SET NULL,
  consent_given_by consent_given_by,
  guardian_name text,
  notice_version integer,
  consent_language text,
  consent_withdrawn_at timestamptz,
  created_by text REFERENCES "user" (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX customers_org_phone_uidx ON customers (org_id, phone);
CREATE INDEX customers_org_phone_idx ON customers (org_id, phone);

CREATE TABLE customer_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
  author_id text REFERENCES "user" (id) ON DELETE SET NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX customer_notes_customer_idx ON customer_notes (customer_id);

CREATE TABLE visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
  assigned_to text REFERENCES "user" (id) ON DELETE SET NULL,
  visit_date date NOT NULL,
  visit_time time,
  purpose text,
  status visit_status NOT NULL DEFAULT 'scheduled',
  followup_comment text,
  last_followup_by text REFERENCES "user" (id) ON DELETE SET NULL,
  last_followup_at timestamptz,
  created_by text REFERENCES "user" (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX visits_org_date_idx ON visits (org_id, visit_date);
CREATE INDEX visits_org_status_idx ON visits (org_id, status);

CREATE TABLE followup_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations (id) ON DELETE CASCADE,
  visit_id uuid NOT NULL REFERENCES visits (id) ON DELETE CASCADE,
  staff_id text REFERENCES "user" (id) ON DELETE SET NULL,
  status_set visit_status NOT NULL,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX followup_logs_visit_idx ON followup_logs (visit_id);

CREATE TABLE audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid REFERENCES organizations (id) ON DELETE CASCADE,
  actor_user_id text REFERENCES "user" (id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_log_org_idx ON audit_log (org_id, created_at);

CREATE TABLE login_lockouts (
  username text PRIMARY KEY,
  failed_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz
);

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations FORCE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers FORCE ROW LEVEL SECURITY;
ALTER TABLE customer_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_notes FORCE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits FORCE ROW LEVEL SECURITY;
ALTER TABLE followup_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE followup_logs FORCE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log FORCE ROW LEVEL SECURITY;

CREATE POLICY organizations_tenant ON organizations
  FOR ALL
  USING (
    current_setting('app.role', true) = 'app_admin'
    OR id::text = current_setting('app.org_id', true)
  )
  WITH CHECK (
    current_setting('app.role', true) = 'app_admin'
    OR id::text = current_setting('app.org_id', true)
  );

CREATE POLICY profiles_tenant ON profiles
  FOR ALL
  USING (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  )
  WITH CHECK (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  );

CREATE POLICY customers_tenant ON customers
  FOR ALL
  USING (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  )
  WITH CHECK (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  );

CREATE POLICY customer_notes_admin ON customer_notes
  FOR ALL
  USING (
    current_setting('app.role', true) = 'admin'
    AND org_id::text = current_setting('app.org_id', true)
  )
  WITH CHECK (
    current_setting('app.role', true) = 'admin'
    AND org_id::text = current_setting('app.org_id', true)
  );

CREATE POLICY visits_tenant ON visits
  FOR ALL
  USING (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  )
  WITH CHECK (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  );

CREATE POLICY followup_logs_tenant ON followup_logs
  FOR ALL
  USING (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  )
  WITH CHECK (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  );

CREATE POLICY audit_log_tenant ON audit_log
  FOR ALL
  USING (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  )
  WITH CHECK (
    current_setting('app.role', true) = 'app_admin'
    OR org_id::text = current_setting('app.org_id', true)
  );

GRANT USAGE ON SCHEMA public TO app_rls;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  organizations,
  profiles,
  customers,
  customer_notes,
  visits,
  followup_logs,
  audit_log
TO app_rls;
GRANT app_rls TO CURRENT_USER;
