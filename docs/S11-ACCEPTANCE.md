# s11 acceptance plan

Architecture review complete. Implementation and release verification pending. All six gates apply to the same candidate. Link evidence in [progress](progress.md) using the [scenario IDs](../openspec/changes/s11-account-isolation/specs/account-isolation/spec.md) and [ordered tasks](../openspec/changes/s11-account-isolation/tasks.md).

## A. Functional coverage · QA11.1

Run Vitest units for policy and time rules, PostgreSQL 17 integration tests on a disposable garden_test, REST contract checks against OpenAPI 3.1 and Playwright journeys. Exercise admin creation, invitation, open signup and approval including denied states. Include local username and verified email, OIDC with and without provisioning, group restrictions, optional TOTP and recovery. Check response schemas, error codes, pagination and idempotent retries. Retest private Wiki SSR and one-tap watering.

## B. Security · QA11.2

Use separate users, a nonmember administrator and actual runtime database roles. Verify membership on reads and writes, RLS after pool reuse, privacy of search, counts, downloads and SSR. Check session revocation, device logout, optional factor recovery, expired links and one-use codes. Use synthetic markers to check logs, audit, diagnostics and exports for leaked credentials or other accounts' private data.

## C. Performance · QA11.3

Targets await measurement. Use a 2 vCPU, 4 GB RAM deployment with 1,000 registered accounts, 50,000 plants and 50 concurrent active users. Capture resource limits, release, dataset distribution and script revision. Run the load generator separately.

| Measurement | p95 limit |
|---|---:|
| API reads | 300 ms |
| API writes | 500 ms |
| Login | 1,000 ms |
| Eligible job to handler start | 5,000 ms |

Proposed reproducible protocol: warm up for two minutes, then measure ten minutes of repeated collection reads, plant updates, local logins and background exports. Record the mix and rates. Time login separately from other API calls. Start queue timing at the later of scheduled eligibility and commit, including outbox delay. Use nearest-rank p95 per class. Preserve raw timings, request counts, failures, timeouts, pending jobs and database load. Missing classes or unexplained failures prevent a pass. Report slower provider-dependent logins separately.

## D. Interface · QA11.4

Run Chromium, WebKit and Firefox across EN and RU, Latte and Mocha, at 320, 390, 768, 1024, 1440 and 1920 CSS pixels. Include keyboard-only navigation, dialog focus return, zoom, contrast, screen reader labels and errors. Combine automated checks with manual evidence for each applicable WCAG 2.2 AA criterion. Record browser versions and justify exclusions.

## E. Operations · QA11.5

Use isolated Docker Compose volumes. Start with no SMTP or OIDC, complete setup once and verify local login and private gardens after a full container restart. Stop a worker during a job and verify one durable result after recovery. Restore a backup into a separate deployment, reconcile subsequent deletions, verify access boundaries and record recovery duration. Test optional integrations separately.

## F. Delivery · QA11.6

Require GitHub Actions evidence for pnpm spec:check, lint, typecheck, test, test:integration, i18n:check, build and test:e2e, plus container checks. Extend the current two-engine setup with Firefox before claiming coverage. Record the initial failing test and final result for each behavior. Each evidence entry needs scenario ID, test name or manual procedure, commit, environment, command, expected and observed outcomes, and artifact location. Distinguish failures, skips and unrun checks. Require separate explicit acceptance per epic before archival.
