# Implementation log

See [release verification](RELEASE.md) for commands, timings, failures, fixes and remaining manual checks. Stages 1–9 were integrated on December 27, 2026. The deployment rehearsal continued on December 31.

| Change and commit | Scenario IDs | Test or manual evidence | Command and outcome | Remaining work |
|---|---|---|---|---|
| s01 · `3a6ddd7` | F01–F02 | Vitest, Supertest, WebKit | Local PostgreSQL 17, migration replay, readiness failure, typecheck, lint and production build passed | See container rehearsal |
| s02 · `f820767` | I01, I02, L01, T01 | public.spec.ts, start.spec.ts | 4 Playwright checks passed in Chromium and WebKit, 151 keys per locale | See s08 |
| s03-owner-session · `3fe751c` | A01–A04 | auth.test, return.test, login.spec | PostgreSQL, Chromium and WebKit passed | See release verification |
| s04-species-catalog · `da8352c` | C01–C02 | catalog.test.ts | Seed replay, case and literal matching passed, picker exercised in s05 | See release verification |
| s05-plant-collection · `ff86dec` | P01–P04, C02 | collection.spec, plants.test, dates.test | CRUD passed in both browsers and PostgreSQL | See release verification |
| s06-watering-log · `7fadf15` | W01–W03 | watering.test.ts | Race, duplicate, conflict, chronology and single-event checks passed | See release verification |
| s07-responsive-dashboard · `69de97a` | D01–D04 | water.spec and collection.spec | 4 Chromium and WebKit journeys passed | See release verification |
| s08-plant-wiki · `136567f` | K01–K04 | wiki.spec.ts | Both browsers, both languages, script-free reads and editor fields, guest isolation, 404 and edit passed | See release verification |
| s09-release-checks · `f50b8c0` | Q01–Q02 | See verification index | PASS in [verify](https://github.com/whoasup/garden-calendar/actions/runs/52922021923/job/163844157736), local contract canary rejected | See release verification |
| s10-self-host · `d559f6d`, `19d4962` | R01–R02 | tests/containers.sh, tests/https.mjs | PASS in disposable Docker deployment | Live host, external vault and public DNS are outside the rehearsal |

## Verification index · 2026-12-31

Local runs use Node 24.24, PostgreSQL 17, Linux x86-64, Xeon Platinum 8573C, 9 visible CPUs and approximately 10 GiB visible memory on a shared runner. This is not the proposed dedicated 2 vCPU host. Commands from the project root were `pnpm spec:check`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm test`, `pnpm test:integration`, `pnpm lint`, `pnpm typecheck`, `pnpm i18n:check`, `pnpm build`, `node tests/reset.mjs`, `node tests/bench.mjs` and `pnpm test:e2e`. The test database is disposable. The contract canary used an ISO timestamp instead of a date in a temporary copy of the valid payload. Vitest rejected the copy as expected. See the release report for the final run and exceptions.

The matrix below links each acceptance ID to its test family. “Suite” means the indicated checks exercised the behavior. Tests group multiple scenarios and do not provide independent per-row certification. “Partial” identifies additional manual or failure-path checks still required. Browser sizes are emulated. Keyboard automation covers focus, Enter, Tab and Escape. Physical devices, screen readers, 200% browser zoom and full manual keyboard traversal are unverified.

| Scenario | Behavior | Evidence family | Scope |
|---|---|---|---|
| F01.1 | Empty database | health.test, clock.test, start.spec | Suite |
| F01.2 | Restart | containers.sh | Suite |
| F02.1 | Connection lost | health.test, clock.test, start.spec | Suite |
| F02.2 | Recovery | containers.sh | Suite |
| F02.3 | Invalid configuration | config.test | Suite |
| I01.1 | First visit | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I01.2 | Preference | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I01.3 | Direct link | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I01.4 | Fallback | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I01.5 | Unknown prefix | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I02.1 | Preserved location | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I02.2 | Unsaved form | recovery.spec | Suite |
| I02.3 | Catalog drift | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
| I02.4 | Moscow dates | edge.spec, public.spec, calendar.spec, messages.mjs | Suite |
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
| A03.3 | Expiration | auth.test | Suite |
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
| C02.3 | Directory outage | recovery.spec | Suite |
| P01.1 | Same species | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P01.2 | Manual creation | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P01.3 | Mandatory date | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P01.4 | Event failure | plants.test | Suite |
| P02.1 | Boundaries | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P02.2 | Invalid values | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P02.3 | Plain text | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P02.4 | Language change | dates.test, plants.test, collection.spec, wiki.spec | Partial |
| P03.1 | Search | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P03.2 | Interval change | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P03.3 | Conflict | dates.test, plants.test, collection.spec, wiki.spec | Suite |
| P04.1 | Cancel | water.spec | Suite |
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
| D04.1 | First login | collection.spec | Suite |
| D04.2 | No results | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| D04.3 | Offline | dates.test, clock.test, calendar.spec, quality.spec, water.spec | Suite |
| K01.1 | Initial visit | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K01.2 | Search | water.spec | Suite |
| K01.3 | Empty collection | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K01.4 | Navigation | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.1 | Index HTML | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.2 | Detail HTML | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.3 | Edit HTML | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.4 | Missing plant | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K02.5 | Unavailable API | wiki.spec, edge.spec, quality.spec, plants.test | Partial |
| K03.1 | Shared fields | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K03.2 | Private notes | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K03.3 | Validation | recovery.spec, wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K03.4 | Conflict | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K03.5 | Cancel | recovery.spec, wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K03.6 | Other edits | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K04.1 | Guest deep link | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K04.2 | Cache isolation | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K04.3 | Deleted entry | wiki.spec, edge.spec, quality.spec, plants.test | Suite |
| K04.4 | Session expires | recovery.spec | Suite |
| Q01.1 | Two devices | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Suite |
| Q01.2 | Clean installation | water.spec | Suite |
| Q02.1 | Contract break | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Suite |
| Q02.2 | Latency | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Partial |
| Q02.3 | Accessibility | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Partial |
| Q02.4 | Language coverage | edge.spec, quality.spec, contracts.test, bench.mjs, wiki.spec, Garden CI | Partial |
| Q02.5 | Privacy regression | recovery.spec | Suite |
| R01.1 | Clean server | containers.sh, https.mjs, RUNBOOK.md | Docker rehearsal |
| R01.2 | Network boundary | containers.sh, https.mjs, RUNBOOK.md | Docker rehearsal |
| R01.3 | Restart | containers.sh, https.mjs, RUNBOOK.md | Docker rehearsal |
| R01.4 | SSR path | containers.sh, https.mjs, RUNBOOK.md | Docker rehearsal |
| R02.1 | Restore | containers.sh, https.mjs, RUNBOOK.md | Docker rehearsal |
| R02.2 | Failed migration | containers.sh, https.mjs, RUNBOOK.md | Docker rehearsal |
| T01.1 | Initial appearance | public.spec, quality.spec, recovery.spec, water.spec | Partial |
| T01.2 | Remembered selection | public.spec, quality.spec, recovery.spec, water.spec | Suite |
| T01.3 | Private content | public.spec, quality.spec, recovery.spec, water.spec | Partial |

## Manual review and remaining coverage

The following checks supplement the suites. Source inspection confirms the intended safeguards and identifies what still needs an independent environment or a focused failure test. For reproduction use the corresponding scenario in [acceptance.md](acceptance.md) and the [reference journey](qa.md).

| Cases | Reviewed evidence | Additional verification |
|---|---|---|
| I02.4, D01.4 | core.ts uses the Moscow zone, client formatDay uses UTC for calendar values and the clock test covers the rollover boundary. | Run two physical devices across a real Moscow midnight. |
| L01.2, L01.3 | Public metadata comes from localized catalogs. sitemap.ts emits only /en and /ru. The guest marker test reads public, sitemap and protected responses. The HTTPS smoke test checks canonical origin and HTML language. | Check the deployed public domain, redirects and both alternate URLs after DNS setup. |
| P02.4 | Only the interface locale changes in Header. The editor and Wiki use the saved plant record and render owner input as plain text. | Confirm the expected personal spellings after importing an existing collection. |
| W01.4 | Row locking and the equal-date return precede the stale-version check. watering.test exercises the duplicate case. The client invalidates the collection query after an uncertain mutation. | Interrupt a response after commit and verify exactly one entry on reload. |
| D02.1 | The query orders by due date, lowercase name and UUID in one snapshot. | Verify ties on the actual production collation. |
| D03.3, D03.4, T01.1, T01.3 | status.tsx pairs icons with localized text. The first head script selects the theme when there is no cookie. Automated checks exercise both palettes, keyboard navigation, widths and contrast. | Test initial paint on a slow device, physical keyboards, color filters and screen readers. |
| K01.3, K03.3, K03.5, K04.3 | The Wiki checks empty results separately from a failed read. The shared editor validates notes, prompts on discard and returns to the article. Deletion and detail reads share one plant ID. | Exercise device Back during a dirty draft and verify behavior after another session deletes the plant. |
| K02.5 | The server fetch uses no-store and throws on service failure. The localized error boundary exposes retry. The container drill checks API readiness with the database offline. | Induce an error only on the internal Wiki fetch and confirm the recovery view in both languages. |
| Q02.2–Q02.4 | Benchmarks, catalogs, browser journeys, axe and hydration checks cover the release paths. | Repeat on the reference machine with assistive technology and the full manual locale matrix. |

## s11 · Private accounts · first implementation increment

The branch starts at planning commit 3d9be91. Only fresh databases are supported. All checks below use isolated local fixtures. Release acceptance remains open.

| Scenarios | Executable evidence | Observed scope |
|---|---|---|
| ID01.1, ID01.2, ID02.1 | tests/integration/identity.test.ts and tests/bootstrap.mjs | Admission lookup failed before implementation. Concurrent setup and invite redemption each yielded one success. CLI tokens, localized entry, two distinct gardens and login exercised in Chromium. |
| ID03.1, ID05.1 | tests/integration/identity.test.ts | Plant detail, journal, list count and delete denied to a nonmember administrator. A separate PostgreSQL 17 check with garden_migrate and garden_app showed one visible row as the member, zero without identity and zero updates and deletes as a nonmember. |
| ID04.1, ID07.1 | tests/integration/identity.test.ts | Admin routes initially returned 404. Tests now cover unauthorized requests, creation, approval, session revocation, blocked login and all four policy branches. Policy changes use fixtures. |
| ID06.1, ID06.3, ID06.4 | tests/integration/queue.test.ts | First test collection failed on missing queue modules. Rollback, retained intent after a failed enqueue, stable identifiers and scheduled time passed with a test adapter and pg-boss. No production worker or export handler yet. |
| ID11.2 partial | tests/unit/clock.test.ts | Berlin spring transition initially returned 21:00 UTC instead of 22:00 UTC. Spring, fall and New York calendar cases pass. Personal preferences remain pending. |
| QA11.1–QA11.6 partial | pnpm spec:check, lint, typecheck, test, test:integration, i18n:check, build and Chromium | 15 OpenSpec items, 17 unit tests, 8 integration tests and 168 keys per language passed. Existing 500-plant benchmark p95 measured 101.1 ms list and 79.3 ms search. This fixture does not establish the reference load targets. |

Remaining work includes ID06.2, ID07.2–ID07.3, ID08–ID13 and all release gates. Complete invitation and administration UI, account limits, provider integration, factor enrollment, device controls, recovery, profile settings, audit, diagnostics and lifecycle workers. Firefox and WebKit installation returned HTTP 403 from Playwright distribution hosts. CI, the independent accessibility audit, restore drill and reference workload have no acceptance results for s11 yet.

The full Chromium project passed 14 of 14 tests on the rebuilt application, including the registration switch that previously timed out. The separate bootstrap run replayed migrations, restarted the API after setup, checked that setup stayed closed with one administrator and garden, then created the second account by invitation. Its private Wiki HTML included a unique plant name only for the member. The final identity test also verified expired invitation rejection, rollback of locked writes, cleared identity on a one-connection pool and denied writes under a restricted role.

### S11 second increment — account security (review pending)

| Scenario | Evidence | Result |
| --- | --- | --- |
| ID09.1–ID09.3 partial, ID14.1–ID14.3 | tests/integration/security.test.ts | Initially missing device and factor endpoints. Verified session ownership, 24-hour and 30-day lifetimes, revocation, encrypted session-bound enrollment, expiry, password checks, replay rejection, code replacement and concurrent single use. |
| ID10.1, ID10.3 partial | tests/integration/security.test.ts | Initially missing recovery module. Verified expired and concurrent links, session invalidation, retention of active TOTP and operator factor reset. |
| ID09, ID14 | tests/e2e/security.spec.ts | The missing Security link initially timed out. Chromium now exercises enrollment, one-time backup login, global sign-out and the signed-out redirect in English and Russian. |

The operator issues a 30-minute link in a trusted terminal. Store the TOTP key separately from the database. SMTP delivery, account administration UI, OIDC, private profiles, broader recent-confirmation coverage and the release gates remain open. Firefox and WebKit installers returned HTTP 403 in this environment.

ID10.1 failed at fragment removal before the reset form existed. On the production build tests/e2e/reset.spec.ts now verifies removal, password replacement and sign-in. The full Chromium project passed 16/16. The strict spec check passed 15 items. Lint, typecheck, build, 214 message keys per locale and 17 unit tests passed. The integration suite passed 11 tests and the subsequent security-only run passed all four including a new enrollment-expiry case.

The isolated bootstrap run passed ID01.1 and ID02.1 after replaying migrations through 016. Reviewed desktop and mobile screenshots with disposable credentials.

### S11 third increment — private profiles (review pending)

ID11.1 tests/integration/security.test.ts initially failed at GET /profile. Two disposable accounts now demonstrate hidden defaults, explicit discovery, strict field projection, no arbitrary account update, exact lookup and withdrawal. A second failing assertion exposed the full creation time when sharing the join date. PostgreSQL now truncates the timestamp to midnight UTC and all five security tests passed on rerun.

The full integration run passed 13 tests. The production build, lint, typecheck, 17 unit tests, 235 keys per language and all 15 strict OpenSpec checks passed. The API was recompiled after the UTC change. The original Chromium test timed out waiting for the Profile link.

Private email, invitations, activity controls and ID11.2 preferences remain open. Lookup is authenticated, exact and confined to this instance. Existing profiles start hidden.

Chromium passed 17/17 including profile preview, persistence, lookup and a 360px overflow check. Firefox and WebKit remain unverified.

### S11 fourth increment — device preferences (review pending)

ID11.2 initially returned 404 on PATCH /preferences and Chromium timed out waiting for the locale selector. The integration test now exercises two active sessions, invalid zone rejection, partial updates and unchanged garden dates. A second run verified account isolation and rejected a submitted login. The clock test uses 22:05 UTC when Honolulu and Moscow have different dates. Date formatting retains the Moscow garden day.

Production build, lint, typecheck, message checks, 18 unit and 14 integration tests passed. Native browser date controls use local browser conventions. First weekday is persisted for future calendar views. Activity, email and invitation privacy remain open under 7.2.

The first full Chromium run exposed a shared fixture dependency. The calendar test saved Russian for the common owner and unrelated cases expected English. The calendar test now uses a disposable invited account, and the test harness clears owner preferences in garden_test before each run. Chromium confirmed persistence of all six options across independent authenticated contexts on focus. Captured desktop and mobile review media using separate disposable sessions.

Chromium passed 17 of 18 in the full rerun. The Wiki scenario switched to Russian and then assumed a typed English URL reset the saved account language. Updated the test to switch back via the header. Its isolated rerun passed, including the server-rendered routes without JavaScript. Firefox and WebKit remain unverified.

### S11 fifth increment — server administration (review pending)

ID04.1 and ID12.1 started with 404 on admin account listing and a Chromium timeout on the missing profile link. The integration test now verifies denial for members, session termination, rejection of stale sessions and concurrent self-demotion versus blocking. One transaction commits, one returns conflict and one active administrator remains. The UI omits self-actions. The browser checks account creation, filtering, grant, revoke, block, unblock and 360px layout.

ID07.1, ID07.2, ID07.3 and ID12.2 partial. Verified mode updates, rejection, refusal of revoked codes and redaction of secrets in the administrative snapshot. Application messaging, reasons for rejection, email binding, SMTP tests, health diagnostics, limits and alerts remain open. The panel uses a 15-minute sign-in window, shows the latest 20 administrative events and searches the loaded account list.

Production build, strict OpenSpec validation, lint, typechecking, 18 unit and 15 integration tests passed. The new confirmation message required action and login samples in the translation test. All 295 keys per locale passed after adding these samples.

The complete Chromium project passed 19/19 on the production build, including the previously adjusted language preference cases. Firefox and WebKit remain unverified.

### S11 delivery checkpoint — CI isolation

QA11.4 and QA11.6 partial. In the previous shared database, Wiki left the owner with English and Latte preferences. Replaying that state in a fresh browser redirected the Russian profile to English and removed the Russian administration link. The normal local suite now resets fixtures between engines. GitHub provisions a separate PostgreSQL service per browser and reports all three results even if one fails. Only Chromium runs the benchmark, bootstrap and shared code checks. Browser failure reports contain synthetic test data and expire after two days. Do not use real credentials in these tests.

This checkpoint delivers reviewed increments without closing S11. Keep unfinished tasks and acceptance gates open.

### S11 incremental delivery and server settings

QA11.4 and QA11.6 checkpoint. [PR 1](https://github.com/whoasup/garden-calendar/pull/1) merged as 2cb7ef9 after all eight push and pull request checks passed. Chromium, WebKit and Firefox used separate PostgreSQL services. Both container jobs exercised clean installation, restart, backup and restore. The local Wiki then administration replay also passed after resetting owner preferences. S11 remains open.

ID15.1 and ID15.2. The integration test initially returned 404 for updating server settings. The Chromium test could not locate the server name input. Concurrent invitation redemption now allocates only the last available slot. The losing token remains valid after lifting the limit. Verified the original Moscow garden and new Tokyo garden, rejection of unauthorized changes, direct account creation at capacity, refusal to lower the cap below usage and audit records.

[Post-merge CI](https://github.com/whoasup/garden-calendar/actions/runs/53258439463) passed on master. On s11-server-settings the production build, typecheck, lint, OpenSpec checks, 303 translated keys, 18 unit tests, 16 integration tests and the mobile-width administrator save/reload scenario passed.

Local Chromium completed all 19 scenarios against the production build. Firefox and WebKit passed on master and have not yet run against the settings branch.

QA11.4 PR 2. GitHub annotations showed edge.spec.ts failing during sign-out in Chromium and WebKit, then Wiki inheriting the abandoned plant. Disable sign-out until hydration, prevent a late session-expiry response from superseding explicit logout and give the concurrent session test a dedicated invited member. The A04 regression check exercises both navigation requests.

Firefox C01 timed out waiting for the plant editor after sign-in. Both Add plant buttons now wait for client mount before accepting clicks. Keep the existing editor assertion and timeout.

### S11 · ID12.2 · administrator diagnostics

- Server settings merged in PR #2 at d51c11f after both browser matrices and both container jobs passed.
- Started with a failing diagnostics request (404) and a missing panel in Chromium. Added administrator-only process, database, storage and account metrics. Verified a second automatic request on the visible page and a change from 4/5 to 5/5 active accounts after approval and manual refresh.
- Added explicit SMTP verification with a recent administrator session, audit event and operator-mounted configuration. A loopback TLS relay verified trusted login, rejected credentials and untrusted certificates with no message submission. A plaintext relay refusing STARTTLS received no credentials. External providers and delivery remain untested.
- Passed lint, typecheck, 19 unit tests, 17 PostgreSQL integration tests, 19 Chromium scenarios, localization, spec checks and production build. The optional Compose overlay was checked with Compose config. The disk metric covers only the API working filesystem.

### S11 · ID06 · outbox retry scheduling

- PR #3 merged at 656fb17 after both diagnostics CI runs passed.
- ID06.1 and ID06.4 in tests/integration/jobs.test.ts initially observed immediate redispatch after a lost acknowledgement. Migration 021 and the relay now preserve the original payload, defer the retry, allow another job through and prevent two concurrent relays from claiming the same row. Tested the delay sequence and five-minute cap in an isolated PostgreSQL schema.
- ID06.3 in tests/integration/queue.test.ts now simulates a completed pg-boss send without acknowledgement. Updated the previous immediate retry assumption to advance retry_at. Matching duplicates are acknowledged and conflicting references are rejected. Both queue suites passed. ESLint initially accepted a direct pg-boss import in jobs.ts. Static and dynamic import probes now fail outside the adapter.
- Task 2.4 remains open for production schema permissions and the worker restart scenario with a durable export result. This stage does not start background processing.
- Final verification passed pnpm db:migrate on garden_test, lint, typecheck, test (19), i18n:check, spec:check, build, test:e2e --project=chromium (19), test:integration (18) and strict OpenSpec validation. A five-second auth timeout during a parallel build did not recur in the standalone integration run. Master CI 53263873163 passed.

### S11 · ID06.2 and ID13.1 · private export

- PR #4 landed at fdcd720. Master workflow 53301767918 passed.
- tests/integration/security.test.ts first observed HTTP 404 on the missing export endpoint. Added allowlisted JSON v1 and CSV from the same snapshot, with one pending request per account. The test checks personal plants and watering dates, CSV quoting and formula handling, owner-only access, blocked accounts and expiry.
- The restart test initially found no queue.consume. The test now commits an export and throws before the success acknowledgement, closes the consumer, changes a plant, restarts against the same pg-boss schema and compares the completed snapshot. This exercises delivery retry and restart, not a full process kill during a lease.
- tests/e2e/profile.spec.ts initially timed out on the missing export action. Chromium now starts a separate worker and checks both links. A separate local demo downloaded both attachments. A clean PostgreSQL 17 instance with infra/initdb.sh accepted all migrations as garden_migrate and started pg-boss as garden_app. The database dump restored into a second database. Full isolated Compose recovery and workload measurements remain separate acceptance gates.
- Passed 19 unit, 19 PostgreSQL integration and 19 Chromium scenarios, build, lint, typecheck, spec:check and i18n:check. At 360px the download actions initially shared a row with the request button. Rebuilt and reran the profile test with separate rows and a 44px minimum target. Verified both downloads again in the recorded demo.
