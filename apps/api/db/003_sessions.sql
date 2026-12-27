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
