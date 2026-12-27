# Garden Calendar

A single-owner, bilingual plant watering journal. Requires Node 24, pnpm 10.34.10 and PostgreSQL 17. Run commands at the repository root. On a clean checkout prepare the environment once and export its variables in both terminals.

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

Open http://localhost:3000. Check readiness at /api/v1/health/ready. Use the development database only on loopback. Keep secrets out of version control.

# Plant Tracker

**Release specification 1.1 · English documentation · English and Russian interface**

This is a planning package for Codex. All implementation tasks remain open. The package contains 10 OpenSpec changes, 30 requirements, 108 acceptance scenarios, 70 tasks, 15 API operations and 138 starter messages per locale.

## Product

A visitor can understand how Plant Tracker works before signing in. One pre-provisioned owner can manage a collection, find plants that need water, record watering in one tap and edit a private, server-rendered Wiki on any screen size.

| Area | Release decision |
|---|---|
| Hosting | One self-hosted HTTPS origin, Docker Compose, Caddy, live Next.js server, NestJS and PostgreSQL |
| Public page | Localized explanation and fictional example, with sign-in for the owner |
| Login | Username and password, separate sessions per device, no registration |
| Dashboard | Responsive cards, database name search, status filters, counts, one-tap watering and undo |
| Personal Wiki | One entry per saved plant. Server-rendered index, article and editor. The dashboard and Wiki share one plant ID and version |
| Directory | Sixteen starter species with English, Russian and Latin names. Manual creation remains available |
| Plant | Editable name, one of eight icons, optional description, 1–365 day interval, required last watering date and optional private care notes |
| Calendar | Europe/Moscow on every device, independent of language and travel |
| Languages | /en and /ru with a persistent selector. English fallback. Preserve saved personal text |
| Stack | Next.js App Router, React, NestJS, PostgreSQL, TypeScript strict, Zod, TanStack Query and Form, shadcn/ui, Tailwind CSS, Lucide, next-intl and OpenSpec |

### Owner journey

A visitor opens the public page, chooses a language and signs in. The dashboard displays overdue plants first, then plants due today, then later deadlines. The owner adds two ficus plants with individual intervals. Each gets a separate Wiki entry. Editing the interval in the Wiki updates the dashboard without changing watering history. A guest cannot view either entry.

A plant watered March 10 on a seven-day interval is due March 17. It is overdue by one day on March 18. A quick watering on March 18 sets the next date to March 25. Undo restores the previous event and deadline. A plant must always have at least one event. Its only event can be corrected.

### Scope defaults

The private Wiki uses one article per saved instance, with plain-text care notes up to 10,000 characters. A user can edit existing plant fields on the same page. The directory remains read-only. Language changes affect interface text and display formatting. Owner content stays in its original language. The public page is available to visitors and authenticated visits to home or login redirect to the dashboard.

The first release excludes registration, sharing, public plant articles, species editing, automatic translation of owner data, photo uploads, external search, push or Telegram alerts, offline writes and generated care advice.

## Delivery sequence

Each row is a separate change and acceptance decision. Implement the smallest complete stage and keep previous behavior working.

| Stage | Change | Deliverable | Acceptance |
|---|---|---|---|
| 1 | `s01-foundation` | Development environment | Verify clean boot, database outage, recovery and a production build. |
| 2 | `s02-localized-public-site` | Public project page and languages | Open both landing pages without JavaScript and verify locale selection, public copy and absence of owner data. |
| 3 | `s03-owner-session` | Login and owner sessions | Verify login and logout in both languages, revocation, two devices and rejection of stale sessions. |
| 4 | `s04-species-catalog` | Bilingual species directory | Seed twice, search in both languages and open a manual draft with the directory offline. |
| 5 | `s05-plant-collection` | Plant collection and schedule | Create plants both ways, reject an empty date, edit a period and delete one same-name plant safely. |
| 6 | `s06-watering-log` | Quick watering and history | Verify concurrent taps, sole-date correction, both undo paths and reload consistency. |
| 7 | `s07-responsive-dashboard` | Responsive dashboard | Verify 320, 390, 768, 1024, 1440 and 1920 pixel views in both languages and cross Moscow midnight. |
| 8 | `s08-plant-wiki` | Private server-rendered plant Wiki | Inspect all three initial HTML responses in both locales, then edit, reload, verify dashboard agreement and test cross-session isolation. |
| 9 | `s09-release-checks` | End-to-end release checks | Produce a passing CI run and evidence for s01 through s09 without hidden skips. |
| 10 | `s10-self-host` | Deployment and recovery | Demonstrate installation, restart, backup, restoration and rollback on staging. Report live deployment separately. |

## Changes from the earlier plan

The former single root collection is now a localized private dashboard. Public pages and language routing ship before authentication. Private Wiki pages are rendered on the server. The API returns both species names and uses stable validation codes. Notes live on the plant record and are excluded from list responses.

For an existing checkout, preserve user edits and accepted work. Compare by capability and scenario ID before migrating. The original s01 remains s01. Former s02 through s06 become s03 through s07. Former s07 and s08 become s09 and s10. The new stages are s02 and s08. All previous scenario IDs are retained. Do not overlay both sets of active changes or reset an existing progress log.

## Start with Codex

Extract the archive and open the plant-tracker directory containing AGENTS.md and openspec/ as the repository root. Keep hidden metadata files. Use Node.js with npm and Docker for implementation. The planning artifacts already exist. There is no need to regenerate them.

### Verify planning artifacts

```bash
npx --yes @fission-ai/openspec@2.4.2 validate --all --strict
npx --yes @fission-ai/openspec@2.4.2 status --all
npx --yes @fission-ai/openspec@2.4.2 instructions apply --change s01-foundation --json
```

A status of 4/4 refers to proposal, design, requirements and tasks. Each change starts with zero of seven tasks completed. The accepted openspec/specs directory stays empty until the first archive. Proposed behavior lives under openspec/changes/<id>/specs/<capability>/spec.md.

### First implementation prompt

```text
Read AGENTS.md, README.md and docs/progress.md. Implement only
s01-foundation from the existing OpenSpec change. Validate the artifacts,
write failing checks and complete the stage with tests. Mark only verified
tasks and record evidence by scenario ID. Report local startup commands,
manual acceptance steps and unresolved issues in English. Stop before
archiving and do not begin s02-localized-public-site.
```

### Acceptance prompt

```text
Review s01-foundation against every scenario and task. Fix gaps within
this stage, run the checks and update docs/progress.md. If all checks
pass, run openspec archive s01-foundation -y, review the merged spec and
run openspec validate --all --strict. Otherwise leave the change open
and document blockers. Stop before starting the next change.
```

### Next implementation prompt

```text
Read AGENTS.md, README.md and docs/progress.md. Verify the accepted
prerequisite. Implement only s02-localized-public-site. Read routes.md,
localization.md and ux.md under docs. Use the supplied EN and RU catalogs.
Prove both localized landing pages work without JavaScript. Update tasks
and scenario evidence. Stop before archiving.
```

For later stages replace change IDs and linked documents with those from the selected design.md. When resuming work, reconcile the task list with actual code and tests first.

## Package map

| Path | Contents |
|---|---|
| AGENTS.md | Codex operating instructions |
| openspec/changes/ | Ten proposals, designs, delta specs, task lists and metadata |
| docs/routes.md | Route table, login redirects, SSR, SEO and private caching |
| docs/localization.md and docs/messages/ | Language rules and paired runtime message files |
| docs/ux.md | Screens, states, responsive layout, validation and accessibility |
| docs/architecture.md | Shared contracts, calendar, query behavior, concurrency and sessions |
| docs/openapi.yaml and docs/database.sql | Machine-readable API and reference schema |
| docs/species.json and docs/calendar-cases.json | Catalog seed and ten calendar test vectors |
| docs/acceptance.md and docs/qa.md | Acceptance matrix and release checks |
| docs/operations.md | Hosting, backup, restore and rollback requirements |
| docs/progress.md and docs/sources.md | Implementation log and documentation references |

## Definition of done

The operator can install the release on a clean staging host. Guests see only public content in both languages. The owner can use the dashboard and edit the private Wiki on mobile and desktop. Direct authorized Wiki requests contain useful HTML before hydration. User data survives restarts. All acceptance scenarios have evidence and the operator has tested recovery and rollback. A live deployment is recorded separately.
