#!/bin/bash
set -eu
[[ "$DATABASE_URL" == */garden_test ]] || exit 2
node tests/check-db.mjs
export APP_ORIGIN=http://127.0.0.1:3000
export OWNER_LOGIN=owner
export TEST_PASS="$(node -p 'crypto.randomUUID()')"
pnpm db:migrate
pnpm db:seed
node tests/reset.mjs
printf '%s\n' "$TEST_PASS" | pnpm owner:create
printf '%s\n' "$TEST_PASS" | pnpm owner:rotate
export TOTP_KEY="$(node -p 'crypto.randomBytes(32).toString("hex")')"
unset TOTP_KEY_FILE
node dist/apps/api/main.js &
api=$!
node dist/apps/api/worker.js &
worker=$!
node node_modules/next/dist/bin/next start apps/web -H 127.0.0.1 -p 3002 &
web=$!
node tests/proxy.mjs &
proxy=$!
trap 'kill "$worker" "$api" "$web" "$proxy" 2>/dev/null || true' EXIT
for try in {1..30}; do
 if curl -fs http://127.0.0.1:3000/api/v1/health/ready && curl -fs http://127.0.0.1:3000/en >/dev/null; then break; fi
 sleep 1
done
# A full local run must start each engine with the same clean owner state.
if (( $# )); then
  pnpm exec playwright test "$@"
else
  for browser in chromium webkit firefox; do
    node tests/reset.mjs
    pnpm exec playwright test --project="$browser"
  done
fi
