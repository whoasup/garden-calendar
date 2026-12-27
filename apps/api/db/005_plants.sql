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

