#!/usr/bin/env bash
set -euo pipefail
umask 077
: "${RESTORE_PROJECT:?must start with recovery-}" "${BACKUP_CERT:?certificate}" "${BACKUP_KEY:?decryption key}"
[[ "$RESTORE_PROJECT" =~ ^recovery-[a-z0-9-]+$ ]]
file=$(realpath "${1:?absolute .cms file}")
[[ "$file" = *.cms && -f "$file" ]]
expected=$(cut -d' ' -f1 <"$file.sha256")
[[ "$expected" = "$(sha256sum "$file" | cut -d' ' -f1)" ]]
cd "$(dirname "$0")/.."
db() { docker compose -p "$RESTORE_PROJECT" -f compose.production.yaml exec -T db "$@"; }
sql() { db psql -XqAt -v ON_ERROR_STOP=1 -U garden_admin -d garden -c "$1"; }
[[ "$(sql "SELECT count(*) FROM pg_tables WHERE schemaname='public'")" = 0 ]] || { echo "Recovery database must be empty" >&2; exit 1; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
openssl cms -decrypt -binary -inform DER -in "$file" -recip "$BACKUP_CERT" -inkey "$BACKUP_KEY" -out "$work/db.dump"
sql "DROP SCHEMA IF EXISTS garden_jobs RESTRICT"
db pg_restore -U garden_admin -d garden --exit-on-error --single-transaction <"$work/db.dump"
sql "CREATE SCHEMA IF NOT EXISTS garden_jobs AUTHORIZATION garden_app"
sql "TRUNCATE sessions; SELECT count(*) FROM plants; SELECT count(*) FROM waterings"
