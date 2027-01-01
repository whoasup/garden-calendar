#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
mkdir secrets || { echo 'Keep the existing secrets directory intact.' >&2; exit 1; }
for key in postgres migrator runtime totp; do
  openssl rand -hex 32 > "secrets/$key"
done
printf 'postgresql://garden_app:%s@db:5432/garden\n' "$(cat secrets/runtime)" > secrets/runtime_url
printf 'postgresql://garden_migrate:%s@db:5432/garden\n' "$(cat secrets/migrator)" > secrets/migration_url
# The directory is owner-only. Compose mounts individual files for non-root UIDs.
chmod 0444 secrets/*
