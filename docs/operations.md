# Self-hosting contract

These are deliverables for s10. The specification archive does not contain executable application images or Compose services yet. The final English RUNBOOK.md must replace assumptions with commands verified on a disposable staging host.

## Host and configuration

Use a Linux host, Docker Engine and Compose v2, a DNS name and inbound TCP 80 and 443. Manage administrator access separately. Caddy terminates TLS, redirects HTTP and routes /api/* to api:3001 with its prefix intact. Everything else goes to web:3000. Run Next.js as a Node server to support private rendering. Keep web, API and PostgreSQL ports private. Provide an isolated app network and a separate database network. Persist PostgreSQL and Caddy state in named volumes. Pin compatible images by digest, run app services unprivileged, bound logs and set restart policies.

| Variable | Purpose |
|---|---|
| APP_DOMAIN and APP_ORIGIN | DNS name and matching HTTPS origin without a trailing slash |
| APP_TIME_ZONE | Europe/Moscow |
| NODE_ENV | production |
| INTERNAL_API_BASE_URL | Fixed server-only URL such as http://api:3001/api/v1. Never expose it in browser bundles |
| WEB_IMAGE and API_IMAGE | Compatible immutable release identifiers |
| POSTGRES_DB and POSTGRES_USER | Database and bootstrap role |
| POSTGRES_PASSWORD_FILE | Bootstrap secret mounted only in the database service |
| DATABASE_URL_FILE | Runtime connection string for a restricted role, without DDL |
| MIGRATION_DATABASE_URL_FILE | Separate migration credentials |
| OWNER_LOGIN | CLI account name. Read the password through a hidden prompt |

Create database roles and grants on first boot. Mount secrets only where required. Allow DATABASE_URL locally. Keep real environment files, dumps and secrets out of Git, image layers, browser variables, logs and CI artifacts. The fixed application host and private internal URL must be validated before serving requests.

## Target command interface

Prepare server-side configuration and private secrets first. Export APP_DOMAIN in the operator shell for the final check. The Compose run jobs must override normal service startup. The final commands must work from the repository root.

```bash
plant_compose() { docker compose --env-file .env -f compose.production.yaml "$@"; }
plant_compose config --quiet
plant_compose pull
plant_compose up -d --wait db
plant_compose run --rm migrate
plant_compose run --rm api pnpm db:seed
plant_compose run --rm api pnpm owner:create
plant_compose up -d --wait api web caddy
plant_compose ps
curl --fail --silent --show-error "https://${APP_DOMAIN}/api/v1/health/ready"
```

Use a least-privilege seed job and an interactive account command. Repeating provisioning must preserve the password. The operator command plant_compose run --rm api pnpm owner:rotate must revoke previous sessions.

Check TLS, both localized landing pages, login and dashboard. Create a test plant and verify its Wiki over the reverse proxy. Inspect cache headers and direct server-rendered content before hydration. Confirm the internal API hostname and cookies are absent from HTML. Recreate containers while preserving volumes and confirm the history, care notes and credentials. Never remove live volumes during normal operations.

## Backup, recovery and rollback

- Proposed targets are a recovery point within 24 hours and recovery time below two hours. Schedule daily pg_dump custom-format backups, verify exit status, checksum and archive listing, and store encrypted off-host. Retain seven daily and four weekly copies plus a pre-upgrade snapshot. Alert the operator on failure. Protect configuration separately and rehearse restoration monthly.
- Write dumps to temporary files, promote only successful outputs and never overwrite the last known good copy. The backup job must use a protected environment, no interactive terminal and no credentials in command logs.
- Restore into a distinct private Compose project and clean volume. Provision roles, verify checksum and version compatibility, then use pg_restore with --exit-on-error. Clear sessions before admitting traffic. Confirm migrations, owner login, collection count, reference dates, intervals, descriptions, language data and care notes. Rotate credentials after suspected compromise.
- For upgrades retain previous image digests, pause writes, snapshot, migrate, launch the pair and perform smoke checks. On failure keep the release closed to traffic. With a compatible schema, restore the old image pair. Otherwise restore the snapshot into a clean database and use the previous images. Reopen writes only after verification.
- Document exact scheduling, backup paths, alerting, measured recovery time and staged rollback evidence without revealing secret values. Report production deployment independently of staging success.
