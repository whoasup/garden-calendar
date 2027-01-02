ALTER TABLE job_outbox
  ADD COLUMN retry_at timestamptz NOT NULL DEFAULT '-infinity',
  ADD COLUMN retry_step smallint NOT NULL DEFAULT 0 CHECK (retry_step BETWEEN 0 AND 6);
