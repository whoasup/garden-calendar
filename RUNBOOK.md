# Garden Calendar operator runbook

Use a dedicated Linux host with Docker Engine, Compose v2, Bash, Git, OpenSSL 3, SSH and curl. Point a DNS name to this host. Permit inbound TCP 80 and 443. Keep administrative access restricted. No client connects directly to PostgreSQL or the internal API. The example assumes a checkout at /srv/garden and commands run there. Replace the example domain and backup destination.

## Initial installation

```bash
git clone --branch master https://github.com/whoasup/garden-calendar.git /srv/garden
cd /srv/garden
umask 077
export APP_DOMAIN=garden.example.org
printf 'APP_DOMAIN=%s\nOWNER_LOGIN=owner\n' "$APP_DOMAIN" > .env
infra/prepare.sh
garden_compose() { docker compose -f compose.production.yaml "$@"; }
garden_compose config --quiet
garden_compose pull db caddy
garden_compose build --pull api web
garden_compose up -d --wait db
garden_compose run --rm --no-deps migrate
garden_compose run --rm --no-deps api node dist/apps/api/cli.js seed
garden_compose run --rm --no-deps api node dist/apps/api/cli.js create
garden_compose up -d --wait api web caddy
garden_compose ps
curl -fsS "https://$APP_DOMAIN/api/v1/health/ready"
```

In another shell, return to /srv/garden, export APP_DOMAIN and define garden_compose again. Keep .env and secrets/ under the operator's control. The secret directory must stay mode 0700. The files are readable by the different UIDs of the individual containers. Keep encrypted copies of the directory and deployment settings separate from database backups. The startup SQL runs only on an empty data volume. Never regenerate secret files for an existing database.

The create command reads a password of 15–128 characters without echo. Store it in a password manager. Use 3–64 lowercase letters, digits, dots, underscores or hyphens for the login. Repeating create for this login leaves the original credentials intact. To change the password and revoke all sessions, run the following command.

```bash
garden_compose run --rm --no-deps api node dist/apps/api/cli.js rotate
```

Caddy obtains the public certificate automatically after DNS is ready. The dependency order waits for PostgreSQL, migrations, API readiness and the web server. Allow a short period for initial certificate issuance. Inspect failures with `garden_compose logs --tail 100 db migrate api web caddy`. Keep logs private. Check HTTP redirects to HTTPS, /ru and /en load, anonymous /en/wiki opens login and an authenticated Wiki works after reload. Check a disposable plant, its interval and history. Delete that fixture. Recheck after `garden_compose restart`. A failed readiness probe with successful liveness indicates a database connection problem.

## Save a recoverable release

Keep a release directory **outside** the checkout. The default local image tags are movable. Freeze the pair and record the exact base service digests before upgrading. Preserve copies of the matching Compose, Caddy and SQL files with the Git revision.

```bash
release=/var/backups/garden/releases/$(git rev-parse HEAD)
mkdir -p "$release"
git rev-parse HEAD > "$release/commit"
for service in api web db caddy; do
  image=$(garden_compose images -q "$service" | head -1)
  docker image inspect "$image" --format '{{.Id}} {{json .RepoDigests}}' > "$release/$service.id"
  docker image tag "$image" "garden-$service:$(git rev-parse HEAD)"
done
docker image save $(for s in api web db caddy; do echo "garden-$s:$(git rev-parse HEAD)"; done) | gzip > "$release/images.tar.gz"
(cd "$release" && sha256sum images.tar.gz > images.tar.gz.sha256)
```

Use Bash with `set -eo pipefail` for release scripts. You can use API_IMAGE, WEB_IMAGE, PG_IMAGE and CADDY_IMAGE for approved tags or registry digests. Use `up --no-build` for existing immutable images. Keep PostgreSQL on major version 17 until a separate data upgrade has been tested. A local image ID only identifies the local build. Registry manifest digests must come from your own published release.

## Encrypted snapshots

On an offline recovery workstation create a dedicated RSA key and public certificate. Protect the private key with a passphrase, keep a second offline copy and transfer only public.pem to the application server. Use a separate key for TLS.

```bash
umask 077
openssl req -x509 -newkey rsa:3072 -days 1095 -subj /CN=garden-backup -keyout private.pem -out public.pem
```

Configure a dedicated SSH destination with a preverified host key, noninteractive key authentication and a precreated private directory. The following example belongs in /etc/garden-backup.env, mode 0600.

```bash
export BACKUP_DIR=/var/backups/garden/daily
export BACKUP_CERT=/etc/garden/public.pem
export BACKUP_TARGET=garden-vault@backup.example.org:/vault/garden
```

Run `source /etc/garden-backup.env && infra/backup.sh` and verify the remote .cms and .sha256 pair. The script checks a custom pg_dump archive, encrypts with CMS AES-256-GCM, then uploads over SSH. The raw temporary dump lives in the private backup directory until the job exits. Use an encrypted filesystem. A transfer failure returns nonzero and retains the local encrypted pair. BACKUP_LOCAL_ONLY=1 is for disposable rehearsals.

Schedule with the operator's crontab and a working mail transport, for example at 02:15 host time. Send a test failure to verify alerts. Independently monitor the age of the newest complete pair at the destination.

```cron
MAILTO=operator@example.org
15 2 * * * /bin/bash -c 'cd /srv/garden && source /etc/garden-backup.env && infra/backup.sh'
```

Configure the vault to retain seven daily and four weekly snapshots plus pre-upgrade copies and protect them from deletion by the upload account. Check capacity, expiration of recipient certificates and restore ability monthly. The proposed objectives are a maximum loss of 24 hours and restoration within two hours. Measure them on the actual host.

## Restore drill

Use an isolated recovery machine with the matching release, a new secrets directory from infra/prepare.sh, the same owner login and a separate test domain. Build or load the saved images. Download an encrypted pair to a protected path. Check its provenance against the trusted vault inventory. Use the correct certificate and matching private key. Keep ingress closed until session revocation and data verification finish.

```bash
export RESTORE_PROJECT=recovery-drill
export BACKUP_CERT=/secure/public.pem BACKUP_KEY=/secure/private.pem
recovery_compose() { docker compose -p "$RESTORE_PROJECT" -f compose.production.yaml "$@"; }
recovery_compose up -d --wait db
infra/restore.sh /secure/garden-EXAMPLE.cms
recovery_compose exec -T db psql -U garden_admin -d garden -c 'SELECT count(*) FROM sessions'
recovery_compose up -d --wait api web caddy
```

The script requires an empty database in a recovery-prefixed project. It verifies the checksum, decrypts, restores transactionally, removes all sessions and prints plant and event counts. If a step fails, keep the services offline and repeat with a fresh recovery project. Expect zero sessions before login. Sign in and compare counts, history, descriptions, dates, care notes, species and periods to the source. Record elapsed time and verify both languages. Never run a second proxy on the same address.

## Upgrade and rollback

1. Stop ingress and writers with `garden_compose stop caddy web api`. Take an encrypted snapshot and preserve the active images and Git SHA before replacing them. Confirm the snapshot is in the vault.
2. Check out the reviewed revision. Build the API and web pair, run the migration and seed commands above. Each SQL batch is one transaction. If either job fails, keep the applications stopped.
3. Bring up the services behind restricted ingress. Smoke-test login, SSR, writes, logout, health and restart before reopening traffic.
4. For compatible schemas, return to the prior checkout. Verify the saved checksum and load the saved images. Set the four image variables to the corresponding saved tags, then start the pair with `garden_compose up -d --no-build --wait api web caddy`. Recheck before reopening traffic.
5. For incompatible schemas, restore the pre-upgrade snapshot into an isolated project with the previous release as above. Verify it before directing the domain to the recovered host. Preserve the failed database for diagnosis. Never use `down -v` on a live stack.

See [verification and outstanding risks](docs/RELEASE.md) for evidence and limits of the rehearsal.

## Rehearsal image IDs

The [December 31 container drill](https://github.com/whoasup/garden-calendar/actions/runs/52921497541/job/163842449580) at `d559f6d` recorded the following image IDs. These identify that particular build. They are not download links or a guarantee that a later build will have the same ID. Use the release capture commands above for your own deployment.

| Image | Rehearsal ID |
|---|---|
| garden-api:local | `sha256:0702eecf0d3fb9357be48b4eb49d443f2a6b7e4d86032216baf6b185431bfd4e` |
| garden-web:local | `sha256:4658b0ad601453e6288009bc29983a783d037e863627eeeda8ab559a03395cca` |
| postgres:17-bookworm | `sha256:b05ed042e6779f57c6a9b67eb475035c254a7ac8b6dfb1280491aa5bd83da3b8` |
| caddy:2-alpine | `sha256:003a97808e781aa9f7e75cc2f43d34d461099031faf5e20faefb9f61126836f0` |

The test verified recovery to the same release after a deliberately failed schema upgrade. Testing a switch between two published application versions, uploading to a real remote vault and public certificate provisioning remain operator checks.

## s11 local account recovery

Use a private operator terminal. Never paste credentials, QR codes, backup codes or recovery links into logs or tickets. The setup script generates secrets/totp once using 32 random bytes encoded as hexadecimal. Keep this encryption key in the protected operator vault separately from database backups. On restore provision the original key before starting the API. A newly generated key cannot decrypt enrolled factors. Do not replace a live key without migrating enrolled secrets.

After verifying the account owner's identity, run one of the following commands with the intended login. Deliver the link privately. Its URL fragment is read by the recovery page and cleared before submitting the password. A newer link supersedes an older one. The link expires in 30 minutes. Redemption ends all sessions and retains the second factor.

```bash
docker compose -f compose.production.yaml exec -T api node dist/apps/api/cli.js reset-link LOGIN ru
```

For documented emergency recovery after loss of both the authenticator and all backup codes, verify the account owner separately and record the incident. The following command removes the factor, outstanding links and sessions. Have the owner enroll a fresh authenticator immediately. Operator actions are distinguished by their audit action names and target account. The database cannot identify the individual shell operator.

```bash
docker compose -f compose.production.yaml exec -T api node dist/apps/api/cli.js reset-factor LOGIN --confirm
```

## Optional SMTP verification

The default stack has no mail network or credentials. To enable the connection check, create an operator-only file at `secrets/smtp.json`. Grant read access to the API container user (UID 1000) and keep the file outside source control and logs. Use an SMTP submission account with limited permissions. Example values are placeholders.

```json
{"host":"smtp.example.org","port":465,"security":"tls","user":"garden@example.org","password":"REPLACE_LOCALLY"}
```

Use `tls` for implicit TLS or `starttls` for mandatory STARTTLS, commonly on port 587. Both require a trusted certificate and TLS 1.2 or newer. Use the same project, environment and two Compose files on subsequent operations.

```bash
docker compose -f compose.production.yaml -f compose.smtp.yaml config --quiet
docker compose -f compose.production.yaml -f compose.smtp.yaml up -d --wait api
```

The overlay adds outbound connectivity to the API via a dedicated network. Restrict outbound traffic to the intended mail provider at the host firewall. Rotate the secret by replacing the file and recreating the API container. For development, point SMTP_CONFIG_FILE at the private JSON file. Sign in as administrator within 15 minutes and use Profile → Server administration → Verify connection. The check authenticates without submitting a message. Delivery and email recovery are separate work. Do not put SMTP credentials into request bodies, screenshots or support reports.

Run `node tests/smtp.mjs` after building to check TLS with a temporary local certificate and loopback relay. No external provider is needed.

## Private export worker

Fresh installations create the garden_jobs schema owned by garden_app. Before upgrading a previously initialized database, run `CREATE SCHEMA IF NOT EXISTS garden_jobs AUTHORIZATION garden_app` as the database administrator in garden and verify the owner. Apply migrations including 022, then start the worker alongside the API. In development pnpm dev starts both. The worker uses the runtime database URL, needs no SMTP or authentication secrets and only joins the data network. Inspect docker compose logs for the worker if generation is delayed.

The profile offers JSON and CSV from the same temporary database snapshot. A new completed-file request replaces the previous snapshot. Repeated requests while pending reuse the job for up to 30 minutes. If processing fails permanently, request a fresh export after that interval. Downloads expire after 24 hours. The worker checks cleanup every minute. Treat backups as sensitive because they can contain private snapshots. Keep the worker stopped during restore. Restore only into an empty recovery database, then start the worker after validating the restored data and running migrations.
