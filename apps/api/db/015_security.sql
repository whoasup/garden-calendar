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
