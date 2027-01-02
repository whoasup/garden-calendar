# Garden Calendar

A private, multi-account watering journal for a self-hosted server. The English and Russian public pages introduce the app without showing the owner's collection. The first visit follows the browser language and color scheme. The owner can switch language and Catppuccin Latte or Mocha independently.

## What you can do

- Add an individual plant manually or start from one of 16 bilingual species. Search by common or Latin name in the directory. Give each plant its own icon, description, period and required last watering date.
- Filter cards by overdue, today or later. Search your own plants by name. Water in one tap, record a missed entry, undo the latest event or correct its date. The only event can be corrected but cannot be removed.
- Read the private, server-rendered Wiki, edit care notes and resolve changes made on another device. Dates use the garden time zone regardless of device location. Each date is a calendar day, even when traveling.

## Deploy

Follow [RUNBOOK.md](RUNBOOK.md) on a Linux server with Docker Compose v2 and a domain. Caddy serves the site and API over HTTPS. The current s11 development branch requires an empty database. Keep the published deployment on its existing release until [acceptance](docs/S11-ACCEPTANCE.md). GitHub Pages cannot serve this deployment.

## Develop

Use Node 24, pnpm 10.34.10, Bash and Docker Compose v2. PostgreSQL 17 is the only local Compose service. Start at the repository root in a clean checkout.

```bash
cp .env.example .env
set -a
source .env
set +a
pnpm install --frozen-lockfile
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed
pnpm exec tsx apps/api/cli.ts setup-token
pnpm dev
```

Open the localized sign-in page at http://localhost:3000/en/login. Enter the single-use setup token and configure the first administrator. Generate tokens only in a private terminal. Issuing a new setup token invalidates the previous one. After initialization, start the server with `pnpm dev`. Keep the origin exact.

The default policy is invitation only. Run `pnpm exec tsx apps/api/cli.ts invite` and share the 72-hour code privately with one intended recipient. They can choose Create account on the sign-in page. Approval requests remain inactive until an administrator accepts them. Administrator actions currently use the [REST API](docs/openapi.yaml). The CLI commands `owner:create` and `owner:rotate` support unattended test fixtures and operator recovery. Rotation revokes the selected administrator's sessions.

Use a separate database for s11 if a previous checkout has initialized PostgreSQL. The migration command rejects the older schema. Keep any previous data intact.

## Verify

Use a separate shell after stopping the dev servers. These checks erase the disposable collection, rotate its password and clear sessions. Never use an existing collection. Create the test database once.

```bash
docker compose exec -T db createdb -U garden garden_test
export DATABASE_URL=postgresql://garden:localonly@127.0.0.1:5432/garden_test
export APP_ORIGIN=http://127.0.0.1:3000 APP_TIME_ZONE=Europe/Moscow
pnpm exec playwright install --with-deps chromium webkit firefox
pnpm spec:check && pnpm lint && pnpm typecheck && pnpm test
pnpm db:migrate && pnpm db:seed && pnpm test:integration
pnpm i18n:check && pnpm build
node tests/reset.mjs && node tests/bench.mjs && pnpm test:e2e
```

For private screenshots with disposable fixture data, run the following command after building and configuring the test database. The generated files stay outside the checkout.

```bash
export SNAP_DIR="$(mktemp -d)"
pnpm test:e2e --project=chromium quality.spec.ts
echo "$SNAP_DIR"
```

## Project guide

- [Release review and roadmap](docs/RELEASE.md) and [execution log](docs/progress.md)
- [Architecture](docs/architecture.md), [OpenAPI](docs/openapi.yaml), [database](docs/database.sql) and [routes](docs/routes.md)
- [UX](docs/ux.md), [localization](docs/localization.md), [acceptance matrix](docs/acceptance.md) and [quality strategy](docs/qa.md)
- [OpenSpec changes](openspec/changes) and [contributor instructions](AGENTS.md)

The workspace uses Next.js App Router, React, next-intl, TanStack Query and Form, shadcn-style components on Radix, Tailwind CSS and Lucide. NestJS hosts the HTTP adapter and PostgreSQL queries. Both sides import shared TypeScript and Zod contracts. The production build requires a running Node server for private SSR.

## Optional two-step verification

Before starting development, generate a persistent secret once in the ignored local environment file. Keep it private. Production uses the mounted key described in [RUNBOOK.md](RUNBOOK.md).

```bash
umask 077
if ! grep -q '^TOTP_KEY\(_FILE\)\?=' .env; then
  printf 'TOTP_KEY=%s\n' "$(openssl rand -hex 32)" >> .env
fi
set -a
source .env
set +a
```

Use Security to enroll an authenticator, save ten one-use recovery codes or end device sessions. Enrollment requires an encryption key. Existing enrolled accounts continue to require a second factor even if the key becomes unavailable. Run `pnpm exec tsx apps/api/cli.ts reset-link LOGIN en` locally to issue a single-use password reset link from a private terminal.
