CREATE TABLE account_audit (
  actor uuid NOT NULL,
  target uuid NOT NULL,
  action text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
DO $$
BEGIN
  IF current_user = 'garden_migrate' THEN
    REVOKE UPDATE,DELETE ON account_audit FROM garden_app;
  END IF;
END $$;
