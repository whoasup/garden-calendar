CREATE TABLE instance (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  setup_hash bytea,
  name text,
  locale text NOT NULL DEFAULT 'en' CHECK (locale IN ('en','ru')),
  zone text NOT NULL DEFAULT 'Europe/Moscow',
  mode text NOT NULL DEFAULT 'invite' CHECK (mode IN ('invite','admin','open','approval')),
  CHECK (name IS NULL OR setup_hash IS NULL)
);
CREATE TABLE owner (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  login text NOT NULL UNIQUE CHECK (login ~ '^[a-z0-9._-]{3,64}$'),
  password_hash text NOT NULL,
  admin boolean NOT NULL DEFAULT false,
  state text NOT NULL DEFAULT 'active' CHECK (state IN ('active','blocked','pending')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE invites (
  hash bytea PRIMARY KEY,
  expires_at timestamptz NOT NULL
);
CREATE TABLE gardens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone text NOT NULL
);
CREATE TABLE memberships (
  garden_id uuid REFERENCES gardens ON DELETE CASCADE,
  account_id uuid REFERENCES owner ON DELETE CASCADE,
  PRIMARY KEY (account_id,garden_id)
);
CREATE FUNCTION actor_id() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('garden.actor', true),'')::uuid
$$;
CREATE TABLE sessions (
  token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32),
  owner_id uuid NOT NULL REFERENCES owner(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at)
);
CREATE INDEX sessions_expiry ON sessions(expires_at);
CREATE INDEX sessions_account ON sessions(owner_id);
CREATE TYPE plant_icon AS ENUM ('leaf','sprout','flower','flower-2','tree-pine','tree-deciduous','trees','clover');
CREATE TABLE species (
  key text PRIMARY KEY CHECK (key ~ '^[a-z0-9-]{1,80}$'),
  name_en text NOT NULL CHECK (char_length(name_en) BETWEEN 1 AND 80),
  name_ru text NOT NULL CHECK (char_length(name_ru) BETWEEN 1 AND 80),
  latin_name text NOT NULL,
  icon plant_icon NOT NULL
);
CREATE TABLE plants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  garden_id uuid NOT NULL REFERENCES gardens(id),
  species_key text REFERENCES species(key) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80 AND name = btrim(name)),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  icon plant_icon NOT NULL DEFAULT 'leaf',
  interval_days integer NOT NULL CHECK (interval_days BETWEEN 1 AND 365),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE waterings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id uuid NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  watered_on date NOT NULL CHECK (watered_on >= DATE '1900-01-01'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plant_id, watered_on)
);
CREATE FUNCTION plant_overview(p_today date)
RETURNS TABLE (plant_id uuid, last_watered_on date, next_due_on date, delta_days integer, status text)
LANGUAGE sql STABLE AS $$
  WITH dates AS (
    SELECT p.id, w.last_day, w.last_day + p.interval_days AS due
    FROM plants p LEFT JOIN LATERAL (
      SELECT max(watered_on) AS last_day FROM waterings WHERE plant_id=p.id
    ) w ON true
  )
  SELECT id, last_day, due, due - p_today,
    CASE WHEN due IS NULL THEN NULL
         WHEN due < p_today THEN 'overdue'
         WHEN due = p_today THEN 'today'
         ELSE 'upcoming' END
  FROM dates
$$;

-- s08. A Wiki entry shares identity and version with its plant.
ALTER TABLE plants ADD COLUMN care_notes text NOT NULL DEFAULT ''
  CHECK (char_length(care_notes) <= 10000);
-- Production runtime credentials cannot change migration history.
DO $$
BEGIN
  IF current_user = 'garden_migrate' THEN
    REVOKE ALL ON TABLE schema_versions FROM garden_app;
  END IF;
END $$;
-- Aggregate once even before a bulk import has fresh planner statistics.
CREATE OR REPLACE FUNCTION plant_overview(p_today date)
RETURNS TABLE (plant_id uuid, last_watered_on date, next_due_on date, delta_days integer, status text)
LANGUAGE sql STABLE AS $$
  WITH dates AS (
    SELECT p.id, w.last_day, w.last_day + p.interval_days AS due
    FROM plants p LEFT JOIN (
      SELECT plant_id, max(watered_on) AS last_day FROM waterings GROUP BY plant_id
    ) w ON w.plant_id=p.id
  )
  SELECT id, last_day, due, due - p_today,
    CASE WHEN due IS NULL THEN NULL
         WHEN due < p_today THEN 'overdue'
         WHEN due = p_today THEN 'today'
         ELSE 'upcoming' END
  FROM dates
$$;
CREATE INDEX plants_garden ON plants(garden_id);
ALTER TABLE plants ENABLE ROW LEVEL SECURITY;
ALTER TABLE plants FORCE ROW LEVEL SECURITY;
ALTER TABLE waterings ENABLE ROW LEVEL SECURITY;
ALTER TABLE waterings FORCE ROW LEVEL SECURITY;
CREATE POLICY member_plants ON plants USING (
  garden_id IN (SELECT garden_id FROM memberships WHERE account_id=actor_id())
);
CREATE POLICY member_history ON waterings USING (
  EXISTS(SELECT 1 FROM plants WHERE plants.id=waterings.plant_id)
);
CREATE TABLE account_audit (
  actor uuid NOT NULL,
  target uuid NOT NULL,
  action text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
DO $$
BEGIN
  IF current_user = 'garden_migrate' THEN
    REVOKE UPDATE,DELETE ON account_audit FROM garden_app;
  END IF;
END $$;
CREATE TABLE job_outbox (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('export','erase')),
  resource uuid NOT NULL,
  available_at timestamptz NOT NULL
);
CREATE INDEX outbox_order ON job_outbox(available_at,id);
ALTER TABLE sessions
 ADD COLUMN id uuid UNIQUE NOT NULL DEFAULT gen_random_uuid(),
 ADD COLUMN agent text NOT NULL DEFAULT '',
 ADD COLUMN last_seen timestamptz NOT NULL DEFAULT now();
CREATE TABLE account_factors (
 account_id uuid PRIMARY KEY REFERENCES owner ON DELETE CASCADE,
 encrypted_seed bytea NOT NULL,
 pending_until timestamptz,
 pending_session uuid,
 last_step bigint,
 CHECK ((pending_until IS NULL) = (pending_session IS NULL))
);
CREATE TABLE recovery_codes (
 account_id uuid REFERENCES account_factors ON DELETE CASCADE,
 digest bytea NOT NULL,
 PRIMARY KEY(account_id,digest)
);
CREATE TABLE password_resets (
 account_id uuid PRIMARY KEY REFERENCES owner ON DELETE CASCADE,
 digest bytea NOT NULL UNIQUE,
 expires_at timestamptz NOT NULL
);
ALTER TABLE owner ADD COLUMN profile_settings jsonb NOT NULL DEFAULT
 '{"displayName":"","bio":"","discoverable":false,"showName":false,"showBio":false,"showJoined":false}'::jsonb;
ALTER TABLE owner ADD COLUMN preferences jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE invites ADD COLUMN id uuid UNIQUE NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE instance ADD COLUMN account_limit integer CHECK (account_limit > 0);
