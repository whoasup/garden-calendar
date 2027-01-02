CREATE TABLE password_resets (
 account_id uuid PRIMARY KEY REFERENCES owner ON DELETE CASCADE,
 digest bytea NOT NULL UNIQUE,
 expires_at timestamptz NOT NULL
);
