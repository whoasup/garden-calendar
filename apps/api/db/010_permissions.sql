-- Production runtime credentials cannot change migration history.
DO $$
BEGIN
  IF current_user = 'garden_migrate' THEN
    REVOKE ALL ON TABLE schema_versions FROM garden_app;
  END IF;
END $$;
