#!/usr/bin/env bash
# Only run on an isolated hosted CI runner. All fixtures are disposable.
set -euo pipefail
[[ "${GITHUB_ACTIONS:-}" = true && "${RUNNER_ENVIRONMENT:-}" = github-hosted ]]
export APP_DOMAIN=localhost APP_ORIGIN=https://localhost OWNER_LOGIN=owner
export TEST_PASS="$(openssl rand -hex 24)"
echo "::add-mask::$TEST_PASS"
export BACKUP_DIR="$RUNNER_TEMP/backups" BACKUP_CERT="$RUNNER_TEMP/public.pem" BACKUP_KEY="$RUNNER_TEMP/private.pem"
export BACKUP_LOCAL_ONLY=1 RESTORE_PROJECT=recovery-ci
openssl req -x509 -newkey rsa:3072 -nodes -keyout "$BACKUP_KEY" -out "$BACKUP_CERT" -days 1 -subj /CN=ci-fixture 2>/dev/null
infra/prepare.sh
stack(){ docker compose -f compose.production.yaml "$@"; }
restore_stack(){ docker compose -p "$RESTORE_PROJECT" -f compose.production.yaml "$@"; }
ready(){
  echo "Checking HTTPS and authenticated SSR on $APP_DOMAIN"
  curl -kfsS --retry 15 --retry-all-errors --retry-delay 2 "$APP_ORIGIN/api/v1/health/ready"
  [[ "$(curl -sS -o /dev/null -w '%{http_code}' http://localhost/)" = 308 ]]
  # Docker creates several veth pairs. Chromium cancels in-flight navigation
  # when Linux finishes IPv6 address assignment, even after HTTP is ready.
  local previous="" current="" stable=0
  for _ in {1..25}; do
    current=$(ip -o address show | awk '{print $2,$3,$4}' | sort)
    if [[ -n "$current" && "$current" == "$previous" ]]; then
      stable=$((stable+1))
    else
      stable=0
    fi
    previous=$current
    if ((stable >= 5)); then break; fi
    sleep 1
  done
  ((stable >= 5)) || { echo "Host interfaces did not stabilize" >&2; return 1; }
  curl -kfsS "$APP_ORIGIN/en/login" >/dev/null
  node tests/https.mjs
}
stack config --quiet
stack build web api
stack up -d --wait db
stack run --no-deps --rm -T migrate
stack run --no-deps --rm -T api node dist/apps/api/cli.js seed
printf '%s\n' "$TEST_PASS" | stack run --no-deps --rm -T api node dist/apps/api/cli.js create
stack up -d --wait api web caddy worker
ready
export RECOVERY_CHECK=1
stack stop db
curl -kfsS "$APP_ORIGIN/api/v1/health/live"
[[ "$(curl -ksS --max-time 3 -o /dev/null -w '%{http_code}' "$APP_ORIGIN/api/v1/health/ready")" = 503 ]]
stack up -d --wait db
curl -kfsS --retry 10 --retry-all-errors "$APP_ORIGIN/api/v1/health/ready"
stack down
stack up -d --wait api web caddy worker
ready
infra/backup.sh
stack down
restore_stack up -d --wait db
infra/restore.sh "$BACKUP_DIR"/garden-*.cms
[[ "$(restore_stack exec -T db psql -U garden_admin -d garden -Atc 'SELECT count(*) FROM sessions')" = 0 ]]
echo 'CREATE TABLE rollback_probe(x int); SELECT 1/0;' >"$RUNNER_TEMP/fail.sql"
if restore_stack run --no-deps --rm -T -v "$RUNNER_TEMP/fail.sql:/app/apps/api/db/999.sql:ro" migrate; then exit 1; fi
[[ "$(restore_stack exec -T db psql -U garden_admin -d garden -Atc "SELECT to_regclass('public.rollback_probe') IS NULL")" = t ]]
restore_stack up -d --wait api web caddy worker
ready
docker image inspect garden-api:local garden-web:local postgres:17-bookworm caddy:2-alpine --format '{{json .RepoTags}} {{.Id}} {{json .RepoDigests}}'
