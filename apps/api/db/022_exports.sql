CREATE TABLE personal_exports (
  id uuid PRIMARY KEY,
  account_id uuid UNIQUE NOT NULL REFERENCES owner ON DELETE CASCADE,
  requested_at timestamptz NOT NULL DEFAULT now(),
  payload jsonb,
  expires_at timestamptz,
  CHECK ((payload IS NULL) = (expires_at IS NULL))
);
