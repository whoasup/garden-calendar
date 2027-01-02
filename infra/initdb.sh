#!/bin/sh
set -eu
export MIGRATOR_PASS="$(cat /run/secrets/migrator)"
export RUNTIME_PASS="$(cat /run/secrets/runtime)"
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<'SQL'
\getenv password_m MIGRATOR_PASS
\getenv password_r RUNTIME_PASS
CREATE ROLE garden_migrate LOGIN PASSWORD :'password_m';
CREATE ROLE garden_app LOGIN PASSWORD :'password_r';
CREATE SCHEMA garden_jobs AUTHORIZATION garden_app;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE,CREATE ON SCHEMA public TO garden_migrate;
GRANT USAGE ON SCHEMA public TO garden_app;
ALTER DEFAULT PRIVILEGES FOR ROLE garden_migrate IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO garden_app;
SQL
unset MIGRATOR_PASS RUNTIME_PASS
