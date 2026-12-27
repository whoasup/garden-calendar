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
