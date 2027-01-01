CREATE TABLE job_outbox (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('export','erase')),
  resource uuid NOT NULL,
  available_at timestamptz NOT NULL
);
CREATE INDEX outbox_order ON job_outbox(available_at,id);
