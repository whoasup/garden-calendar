#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
: "${BACKUP_DIR:?absolute output path}" "${BACKUP_CERT:?public certificate path}"
[[ "$BACKUP_DIR" = /* ]]
if [[ ${BACKUP_LOCAL_ONLY:-0} != 1 ]]; then
  [[ "${BACKUP_TARGET:?user@host:/directory}" =~ ^[a-zA-Z0-9_.@-]+:/[a-zA-Z0-9_./-]+$ ]]
fi
mkdir -p "$BACKUP_DIR"
work=$(mktemp -d "$BACKUP_DIR/.pending.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
db() { docker compose -f compose.production.yaml exec -T db "$@"; }
db pg_dump -U garden_admin -d garden -Fc >"$work/source.dump"
db pg_restore --list <"$work/source.dump" >/dev/null
name=garden-$(date -u +%Y%m%dT%H%M%SZ)-${work##*.}.cms
openssl cms -encrypt -binary -aes-256-gcm -in "$work/source.dump" -outform DER -out "$work/$name" "$BACKUP_CERT"
(cd "$work" && sha256sum "$name" >"$name.sha256")
mv "$work/$name" "$work/$name.sha256" "$BACKUP_DIR/"
cd "$BACKUP_DIR"
if [[ ${BACKUP_LOCAL_ONLY:-0} = 1 ]]; then echo "Local snapshot $name"; exit 0; fi
scp -B -o StrictHostKeyChecking=yes "$name" "$name.sha256" "$BACKUP_TARGET/"
echo "Uploaded $name"
