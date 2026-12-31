# Garden Calendar release review

Reviewed on December 31, 2026. The delivery target is a single privately operated instance. This repository contains the application, migrations, test harness and deployment files. No live domain was provisioned. There are no shared production credentials or prepublished application images.

## What shipped

| Area | Behavior |
|---|---|
| Public site | Localized English and Russian HTML, alternate URLs, sitemap, robots directives, sample plant and sign-in |
| Identity | One CLI-created owner, Argon2id, 30-day server sessions, origin checks, throttling, logout and password rotation |
| Collection | Responsive cards, private search, 16 bilingual species with Latin names, manual creation, duplicate names and eight icons |
| Watering | Required starting date, 1–365 day interval, Moscow calendar, status counts, quick action, missed date, correction and undo in history or from a notification |
| Wiki | Private SSR index, article and editor with notes, plain-text rendering, optimistic version checks and explicit conflict resolution |
| Appearance | System preference on first visit and a persistent choice of Catppuccin Latte or Mocha with contrast adjustments |
| Operations | Docker Compose, Caddy, distinct database roles, migrations, readiness, encrypted snapshots, recovery tooling and GitHub Actions |

The dashboard and Wiki operate on the same records. A successful write increments the plant version. A duplicate watering on the latest date is idempotent. Deleting a plant also deletes its history. Reminders appear in the app. There is no background notification service.

## Verification

The [progress matrix](progress.md) maps scenario IDs to evidence. See [local reproduction](../README.md#verify), [CI](../.github/workflows/checks.yml) and the [operator runbook](../RUNBOOK.md). The tests run against disposable data.

- OpenSpec checks cover ten changes. Lint, strict type checks, production builds, OpenAPI parsing, response-key checks and ICU formatting cover both catalogs of 151 messages. A disposable ISO timestamp mutation in a valid date fixture failed contract validation as intended.
- Automated coverage includes 16 unit cases, six PostgreSQL integration cases and 13 Playwright journeys in each of Chromium and WebKit. A single test may assert many conditions. The individual acceptance rows are not independent test counts.
- The phone journey goes from the public page to sign-in, creation, search, quick watering, both undo paths, missed and corrected dates, reload, Wiki edit and search, deletion with cancel and confirm, and logout. Other tests cover stale drafts, separate sessions, interrupted requests, hidden owner data, protected deep links, no-script reading and operational errors.
- Responsive checks cover widths 320, 360, 390, 639, 640, 768, 959, 960, 1024, 1279, 1280, 1440 and 1920 CSS pixels. Axe rejects serious or critical findings. Keyboard tests exercise Enter, Tab and Escape. Midnight transitions use deterministic API responses and a separate Moscow clock test. This does not require changing the server clock.
- The [initial latency failure](https://github.com/whoasup/garden-calendar/actions/runs/52073033031) measured a 545.8 ms list p95 against a 500 ms limit. Migration 011 aggregates the last watering once per plant. A selective search verifies 111 results instead of accidentally matching the UUID prefix of every fixture. The [subsequent verification job](https://github.com/whoasup/garden-calendar/actions/runs/52073599305/job/161013776398) measured 10.7 ms for the full list and 5.3 ms for search. Both measurements use 500 plants, 10,000 events, ten warm-ups and 100 authenticated loopback requests per workload. Shared-host measurements do not establish an end-user network SLA.
- The [first successful container drill](https://github.com/whoasup/garden-calendar/actions/runs/52921497541/job/163842449580) used localhost with TLS server name indication. IP-only connections had failed during certificate selection. The drill validated an HTTP redirect, secure login, private SSR in both languages, PostgreSQL loss and recovery, persistent data after container recreation, encrypted backup, checksum, restoration in a second Compose project and session revocation. The intentionally failing migration returned SQLSTATE 22012. The transaction removed the probe table and the existing services passed the HTTPS checks again. For a one-plant fixture the interval from snapshot to verified restored login was about 31 seconds. This measures the disposable drill only.
- WebKit detected low contrast while the old background color transitioned beneath new text during a theme switch. Background colors now change immediately. The release checks retain the contrast rule. Earlier browser checks also identified a language-control label mismatch and an editor input race before hydration. Both were corrected.

The [verification job for 19d4962](https://github.com/whoasup/garden-calendar/actions/runs/52922021923/job/163844157736) passed all 26 browser runs after the contrast correction. In the separate container job, Chromium detected a Docker network interface change during the first guest navigation after recreation. A later run reproduced it on the login page. The harness now waits for five consecutive stable network interface samples and checks HTTPS again before starting Chromium. Public GET navigation allows up to three attempts on that specific transport error. Assertions and mutations are never retried by this mechanism. See [master checks](https://github.com/whoasup/garden-calendar/actions?query=branch%3Amaster) for the integrated result.

## Technical review and next actions

| Priority | Finding and user impact | Improvement and verification |
|---|---|---|
| Before public exposure | The rehearsal uses local TLS and an isolated vault substitute. It cannot verify public DNS, certificate issuance or off-host delivery. | Follow the runbook on the target host. Verify the public chain without test flags, upload an encrypted snapshot, check failure alerts and restore from the actual vault. |
| Before upgrades | Docker base and service tags can move. The local application build is not a registry artifact. SQL migrations track filenames, so editing an applied file would create divergent environments. | Keep image IDs, backups and matching revisions. Promote images by digest. Require append-only migration review and add a migration checksum guard. |
| High | Next.js currently needs inline scripts for initial theme and hydration. An inline-script exception in CSP reduces defense in depth. | Move to per-response nonces and a stricter script policy. Retest private SSR, theme selection and hydration behind Caddy before enforcing it. |
| High | The API process holds the IP throttle. Restarts reset counters. Multiple API instances would have independent limits. | Keep one replica, monitor 429s and apply shared rate controls before scaling. Retest the trusted proxy chain if adding a CDN. |
| High | Plant creation can be ambiguous if the response is lost after a successful commit. Same-name plants are legitimate, so name-based deduplication would lose records. | Recheck the collection before retrying. Add client operation IDs with a database uniqueness constraint and a lost-response recovery test. |
| Medium | Substring search, complete lists and schedule aggregation grow with the collection. Results at 500 plants do not justify unbounded growth. | Measure at 5,000 and 50,000 plants. Consider cursor pagination, a trigram index with literal escaping and targeted single-plant reads when needed. |
| Medium | NestJS hosts handlers on its Express adapter. The API currently uses a small SQL runner and manual OpenAPI parity checks. | Extract controllers, guards and providers as the domain grows. Validate every success and error response against the published schema in CI. |
| Medium | Automated keyboard and screen emulation cannot establish complete accessibility or software-keyboard behavior. | Test a real Android phone and iPhone, 200% zoom, screen readers and keyboard-only workflows. Use the remaining manual checks below. |

## Remaining manual checks

Use [acceptance.md](acceptance.md) for exact inputs and outcomes of partial rows. Keep unverified changes open for explicit acceptance.

1. Compare the same collection in Hanoi and Moscow browser zones across 21:00 UTC. Change language and verify identical deadlines, status totals and stable ordering for equal dates. Review first paint before theme hydration on a throttled connection.
2. Inspect both themes with a screen reader, reduced motion, high zoom and a physical keyboard. Open and dismiss dialogs, confirm focus recovery and ensure every badge conveys urgency without color.
3. Exercise slow or lost mutation responses and an unavailable internal API on a direct Wiki request. Verify the first entry and a concurrent deletion while an editor is open.
4. Repeat the benchmark on the proposed 2 vCPU, 4 GB host. Measure backup and recovery with representative data. Rehearse switching between two different immutable releases once a previous production pair exists. Verify off-host retention separately.

## Product roadmap

1. **Reliability and portability.** Add operation IDs, export and import with a dry run, scheduled recovery reports and a compact diagnostics page without private data.
2. **Daily care.** Add rooms, tags, per-plant photos and a weekly watering calendar. Keep the existing one-tap flow and distinguish scheduled dates from recorded events.
3. **Optional reminders.** Introduce explicit opt-in browser notifications, quiet hours and deduplication by plant and Moscow date. Validate missed schedules and revoked permissions.
4. **Shared collections only if requested.** Introduce ownership boundaries, roles, audit events and cross-account access tests before adding any second account.
