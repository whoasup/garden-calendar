# Garden Calendar

A private, single-owner watering journal for a self-hosted server. The English and Russian public pages introduce the app without showing the owner's collection. The first visit follows the browser language and color scheme. The owner can switch language and Catppuccin Latte or Mocha independently.

## What you can do

- Add an individual plant manually or start from one of 16 bilingual species. Search by common or Latin name in the directory. Give each plant its own icon, description, period and required last watering date.
- Filter cards by overdue, today or later. Search your own plants by name. Water in one tap, record a missed entry, undo the latest event or correct its date. The only event can be corrected but cannot be removed.
- Read the private, server-rendered Wiki, edit care notes and resolve changes made on another device. Dates use Europe/Moscow regardless of device location. Each date is a calendar day, even when traveling.

## Deploy

Follow [RUNBOOK.md](RUNBOOK.md) on a Linux server with Docker Compose v2 and a domain. Caddy serves the site and API over HTTPS. A one-time interactive command creates your owner account. There is no default password or public registration. Use the `master` branch. GitHub Pages cannot serve this deployment.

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
pnpm owner:create
pnpm dev
```

Open http://localhost:3000 and sign in as `owner` with the password you chose. Keep the origin exact. Repeating creation preserves the current password. `pnpm owner:rotate` invalidates all sessions. The example credentials are for the loopback development database only.

## Verify

Use a separate shell after stopping the dev servers. These checks erase the disposable collection, rotate its password and clear sessions. Never use an existing collection. Create the test database once.

```bash
docker compose exec -T db createdb -U garden garden_test
export DATABASE_URL=postgresql://garden:localonly@127.0.0.1:5432/garden_test
export APP_ORIGIN=http://127.0.0.1:3000 APP_TIME_ZONE=Europe/Moscow
pnpm exec playwright install --with-deps chromium webkit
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
