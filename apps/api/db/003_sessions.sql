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
