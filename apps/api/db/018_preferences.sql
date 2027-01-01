ALTER TABLE owner ADD COLUMN preferences jsonb NOT NULL DEFAULT '{}'::jsonb;
