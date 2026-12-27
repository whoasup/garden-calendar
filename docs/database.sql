-- Reference schema. Implement as versioned migrations in stage order.
-- s03
CREATE TABLE owner (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  login text NOT NULL UNIQUE CHECK (login ~ '^[a-z0-9._-]{3,64}$'),
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE sessions (
  token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32),
  owner_id smallint NOT NULL REFERENCES owner(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > created_at)
);
CREATE INDEX sessions_expiry ON sessions(expires_at);
-- s04
CREATE TYPE plant_icon AS ENUM ('leaf','sprout','flower','flower-2','tree-pine','tree-deciduous','trees','clover');
CREATE TABLE species (
  key text PRIMARY KEY CHECK (key ~ '^[a-z0-9-]{1,80}$'),
  name_en text NOT NULL CHECK (char_length(name_en) BETWEEN 1 AND 80),
  name_ru text NOT NULL CHECK (char_length(name_ru) BETWEEN 1 AND 80),
  latin_name text NOT NULL,
  icon plant_icon NOT NULL
);
-- s05
CREATE TABLE plants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id smallint NOT NULL DEFAULT 1 REFERENCES owner(id),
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
-- Read the schedule using one Moscow calendar date per request.
CREATE FUNCTION plant_overview(p_today date)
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

-- s08. A Wiki entry shares identity and version with its plant.
ALTER TABLE plants ADD COLUMN care_notes text NOT NULL DEFAULT ''
  CHECK (char_length(care_notes) <= 10000);
