# Implementation log

Record each outcome as PASS, FAIL or BLOCKED with a date, commit, command and scenario IDs.

| Change and commit | Scenario IDs | Test or manual evidence | Command and outcome | Remaining work |
|---|---|---|---|---|
| s01 | F01–F02 | Vitest, Supertest, WebKit | Local PostgreSQL 17, migration replay, readiness failure, typecheck, lint and production build passed | Docker CI pending |
| s02 | I01, I02, L01, T01 | public.spec.ts, start.spec.ts | 4 Playwright checks passed in Chromium and WebKit, 151 keys per locale | Private routes follow |
| s03-owner-session | A01–A04 | auth.test, return.test, login.spec | PostgreSQL, Chromium and WebKit passed | See release verification |
| s04-species-catalog | C01–C02 | catalog.test.ts | Seed replay, case and literal matching passed, picker flow follows | See release verification |
| s05-plant-collection | P01–P04, C02 | collection.spec, plants.test, dates.test | CRUD passed in both browsers and PostgreSQL | See release verification |
| s06-watering-log | W01–W03 | watering.test.ts | Race, duplicate, conflict, chronology and single-event checks passed | See release verification |
| s07-responsive-dashboard | D01–D04 | water.spec and collection.spec | 4 Chromium and WebKit journeys passed | See release verification |
| s08-plant-wiki | K01–K04 | wiki.spec.ts | Both browsers, both languages, script-free reads and editor fields, guest isolation, 404 and edit passed | See release verification |
| s09-release-checks | Q01–Q02 | See verification index | PASS locally, including browser and contract canary checks | Remote CI and manual checks pending |

## Verification index · 2026-12-27

Local runs use Node 24.24, PostgreSQL 17, Linux x86-64, Xeon Platinum 8573C, 9 visible CPUs and approximately 10 GiB visible memory on a shared runner. This is not the proposed dedicated 2 vCPU host. Commands from the project root were `pnpm spec:check`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm test`, `pnpm test:integration`, `pnpm lint`, `pnpm typecheck`, `pnpm i18n:check`, `pnpm build`, `node tests/reset.mjs`, `node tests/bench.mjs` and `pnpm test:e2e`. The test database is disposable. The contract canary used an ISO timestamp instead of a date in a temporary copy of the valid payload. Vitest rejected the copy as expected. See the release report for the final run and exceptions.

The matrix below links each acceptance ID to its test family. “Suite” means the indicated checks exercised the behavior. Tests group multiple scenarios and do not provide independent per-row certification. “Partial” identifies additional manual or failure-path checks still required. Browser sizes are emulated. Keyboard automation covers focus, Enter, Tab and Escape. Physical devices, screen readers, 200% browser zoom, full manual keyboard traversal and the external CI environment are unverified.

| Scenario | Behavior | Evidence family | Scope |
|---|---|---|---|
| F01.1 | Empty database | health.test, clock.test, start.spec | Suite |
| F01.2 | Restart | health.test, clock.test, start.spec | Partial |
| F02.1 | Connection lost | health.test, clock.test, start.spec | Suite |
| F02.2 | Recovery | health.test, clock.test, start.spec | Partial |
| F02.3 | Invalid configuration | health.test, clock.test, start.spec | Suite |
| I01.1 | First visit | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I01.2 | Preference | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I01.3 | Direct link | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I01.4 | Fallback | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I01.5 | Unknown prefix | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I02.1 | Preserved location | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I02.2 | Unsaved form | edge.spec, public.spec, calendar.spec, messages.mjs | Partial |
| I02.3 | Catalog drift | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I02.4 | Moscow dates | edge.spec, public.spec, calendar.spec, messages.mjs | Partial |
| L01.1 | Anonymous visit | edge.spec, public.spec, wiki.spec | Suite |
| L01.2 | Public boundaries | edge.spec, public.spec, wiki.spec | Partial |
| L01.3 | Discovery | edge.spec, public.spec, wiki.spec | Partial |
| A01.1 | Initial setup | auth.test, return.test, login.spec, edge.spec | Suite |
| A01.2 | Another login | auth.test, return.test, login.spec, edge.spec | Suite |
| A01.3 | Rotation | auth.test, return.test, login.spec, edge.spec | Suite |
| A02.1 | Valid credentials | auth.test, return.test, login.spec, edge.spec | Suite |
| A02.2 | Invalid credentials | auth.test, return.test, login.spec, edge.spec | Suite |
| A02.3 | Throttling | auth.test, return.test, login.spec, edge.spec | Suite |
| A03.1 | Guest request | auth.test, return.test, login.spec, edge.spec | Suite |
| A03.2 | Foreign origin | auth.test, return.test, login.spec, edge.spec | Suite |
| A03.3 | Expiration | auth.test, return.test, login.spec, edge.spec | Partial |
| A03.4 | Logout | auth.test, return.test, login.spec, edge.spec | Suite |
| A04.1 | Ordinary login | auth.test, return.test, login.spec, edge.spec | Suite |
| A04.2 | Private destination | auth.test, return.test, login.spec, edge.spec | Suite |
| A04.3 | Unsafe target | auth.test, return.test, login.spec, edge.spec | Suite |
| A04.4 | Signed-in visit | auth.test, return.test, login.spec, edge.spec | Suite |
| C01.1 | Initial load | catalog.test, collection.spec, water.spec | Suite |
| C01.2 | Species search | catalog.test, collection.spec, water.spec | Suite |
| C01.3 | Literal search | catalog.test, collection.spec, water.spec | Suite |
| C01.4 | Bilingual lookup | catalog.test, collection.spec, water.spec | Suite |
| C02.1 | From catalog | catalog.test, collection.spec, water.spec | Suite |
| C02.2 | No match | catalog.test, collection.spec, water.spec | Suite |
| C02.3 | Directory outage | catalog.test, collection.spec, water.spec | Partial |
| P01.1 | Same species | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P01.2 | Manual creation | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P01.3 | Mandatory date | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P01.4 | Event failure | dates.test, plants.test, collection.spec, wiki.spec | Partial |
| P02.1 | Boundaries | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P02.2 | Invalid values | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P02.3 | Plain text | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P02.4 | Language change | dates.test, plants.test, collection.spec, wiki.spec | Partial |
| P03.1 | Search | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P03.2 | Interval change | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P03.3 | Conflict | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P04.1 | Cancel | dates.test, plants.test, collection.spec, wiki.spec | Partial |
| P04.2 | Confirm | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| W01.1 | Ordinary watering | watering.test, water.spec, edge.spec | Suite |
| W01.2 | Two devices | watering.test, water.spec, edge.spec | Suite |
| W01.3 | Midnight | watering.test, water.spec, edge.spec | Suite |
| W01.4 | Lost reply | watering.test, water.spec, edge.spec | Partial |
| W02.1 | Past day | watering.test, water.spec, edge.spec | Suite |
| W02.2 | Invalid day | watering.test, water.spec, edge.spec | Suite |
| W02.3 | Repeat | watering.test, water.spec, edge.spec | Suite |
| W03.1 | Undo | watering.test, water.spec, edge.spec | Suite |
| W03.2 | Only event | watering.test, water.spec, edge.spec | Suite |
| W03.3 | Stale undo | watering.test, water.spec, edge.spec | Suite |
| W03.4 | Invalid order | watering.test, water.spec, edge.spec | Suite |
| D01.1 | Today | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| D01.2 | Overdue | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| D01.3 | Upcoming | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| D01.4 | Travel | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Partial |
| D02.1 | Stable order | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Partial |
| D02.2 | Combined filters | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| D02.3 | After watering | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| D03.1 | Small phone | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| D03.2 | Wide desktop | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| D03.3 | Keyboard | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Partial |
| D03.4 | Without color | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Partial |
| D04.1 | First login | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Partial |
| D04.2 | No results | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| D04.3 | Offline | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| K01.1 | Initial visit | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K01.2 | Search | wiki.spec, edge.spec, quality.spec, plants.test | Partial |
| K01.3 | Empty collection | wiki.spec, edge.spec, quality.spec, plants.test | Partial |
| K01.4 | Navigation | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.1 | Index HTML | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.2 | Detail HTML | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.3 | Edit HTML | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.4 | Missing plant | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.5 | Unavailable API | wiki.spec, edge.spec, quality.spec, plants.test | Partial |
| K03.1 | Shared fields | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K03.2 | Private notes | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K03.3 | Validation | wiki.spec, edge.spec, quality.spec, plants.test | Partial |
| K03.4 | Conflict | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K03.5 | Cancel | wiki.spec, edge.spec, quality.spec, plants.test | Partial |
| K03.6 | Other edits | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K04.1 | Guest deep link | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K04.2 | Cache isolation | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K04.3 | Deleted entry | wiki.spec, edge.spec, quality.spec, plants.test | Partial |
| K04.4 | Session expires | wiki.spec, edge.spec, quality.spec, plants.test | Partial |
| Q01.1 | Two devices | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Suite |
| Q01.2 | Clean installation | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Partial |
| Q02.1 | Contract break | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Suite |
| Q02.2 | Latency | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Partial |
| Q02.3 | Accessibility | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Partial |
| Q02.4 | Language coverage | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Partial |
| Q02.5 | Privacy regression | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Partial |
| R01.1 | Clean server | RUNBOOK.md and infra/ | Staging |
| R01.2 | Network boundary | RUNBOOK.md and infra/ | Staging |
| R01.3 | Restart | RUNBOOK.md and infra/ | Staging |
| R01.4 | SSR path | RUNBOOK.md and infra/ | Staging |
| R02.1 | Restore | RUNBOOK.md and infra/ | Staging |
| R02.2 | Failed migration | RUNBOOK.md and infra/ | Staging |
| T01.1 | Initial appearance | public.spec, quality.spec, water.spec | Partial |
| T01.2 | Remembered selection | public.spec, quality.spec, water.spec | Suite |
| T01.3 | Private content | public.spec, quality.spec, water.spec | Partial |
