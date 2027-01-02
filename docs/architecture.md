# Technical design

## Boundaries

Use a TypeScript strict pnpm monorepo. One browser origin serves both Next.js and NestJS via Caddy. Browser reads and writes use /api/v1. Server-rendered reads use a fixed internal endpoint. Web never connects to PostgreSQL. Maintain one NestJS instance for the first release. Redis, an additional BFF, background queues and an extra client store are outside this scope.

| Location | Responsibility |
|---|---|
| apps/web | Next.js App Router, React, next-intl, server reads, TanStack Query and Form, shadcn/ui, Tailwind CSS and lucide-react |
| apps/api | NestJS application with routes registered on the Express adapter, PostgreSQL and injectable time functions |
| packages/contracts | Strict Zod input and response schemas, inferred types, stable enums and error codes without server imports |
| apps/api/db | Parameterized pg queries, ordered SQL migrations with a transaction-scoped advisory lock and idempotent species seed |
| tests/e2e | Playwright with real services and isolated data |
| infra | Multi-stage images, proxy, backup, restore and smoke checks |

Start with Node 24, pnpm and PostgreSQL 17 using UTF-8 and a locale supporting Cyrillic lowercase. Pin compatible versions and commit one lockfile at s01. Validate canonical equivalence and case folding with real database tests.

## Contract

Use openapi.yaml as the transport target. Implement Zod at request boundaries and verify responses and client parsing against the contract in CI. Keep changes synchronized with OpenSpec. JSON object inputs reject unknown fields. Validate paths and query parameters, reject duplicated scalar parameters. Writes with bodies require application/json. Set a body limit of 128 KiB to accommodate Unicode notes. Logout and DELETE have no body.

| API relative to /api/v1 | Result |
|---|---|
| GET /health/live and /health/ready | ok, with minimal 503 readiness on database failure |
| POST /auth/login and GET /auth/session | Login, expiration and server calendar |
| POST /auth/logout | 204 and cookie deletion |
| GET /species?q= | Stable key, names.en, names.ru, latinName and icon |
| GET /plants?q=&status=all | Summary items, counts and calendar, excluding notes |
| POST /plants | 201 with summary, initial event and version 1. The event is stored in history |
| GET /plants/{plantId} | Full private detail including careNotes |
| PATCH /plants/{plantId} | Updated detail. Requires name, icon, description and intervalDays. Optional careNotes preserves existing text if omitted |
| DELETE /plants/{plantId} | 204 after cascading removal |
| GET /plants/{plantId}/waterings | Newest-first items and plant version |
| POST /plants/{plantId}/waterings | Current summary, event and created flag |
| PATCH or DELETE /plants/{plantId}/waterings/{eventId} | Summary after correction or undo |

The target contract includes s08. Before s08 a detail read or edit can return careNotes as an empty string. Introduce persistence and enable note edits in s08. Keep any early schema snapshot aligned with its active stage. Never silently discard a submitted note. Wiki pages reuse the collection endpoints. There is no independent article database or public entry API.

### Examples

Create a plant with POST /plants.

```json
{"name":"Window ficus","description":"Living room","icon":"leaf","intervalDays":7,"lastWateredOn":"2026-03-10","speciesKey":null}
```

Read the detail on March 18.

```json
{"id":"1689462c-f6b0-4a1c-9192-d5bafa6b7aa6","name":"Window ficus","description":"Living room","icon":"leaf","intervalDays":7,"speciesKey":null,"lastWateredOn":"2026-03-10","nextDueOn":"2026-03-17","deltaDays":-1,"status":"overdue","version":1,"careNotes":""}
```

PATCH the same plant with X-Plant-Version equal to 1.

```json
{"name":"Window ficus","description":"Living room","icon":"leaf","intervalDays":5,"careNotes":"Rotate the pot on Sundays."}
```

The response has version 2 and nextDueOn 2026-03-15. Posting {"mode":"today","wateredOn":"2026-03-18"} with version 2 returns created=true, version 3 and nextDueOn 2026-03-23. The saved note survives both operations.

## Validation, search and error handling

Normalize names and queries to NFC and trim surrounding whitespace. Count Unicode code points. Apply the limits in ux.md. Use numeric integers for JSON periods. Reject unrecognized icons and species keys. Use a static map of eight Lucide imports. The personal name can repeat. Never translate or parse HTML from user-entered text. Event dates must exist, be YYYY-MM-DD, and fall between 1900-01-01 and Moscow today inclusive.

Search in PostgreSQL using parameterized strpos(lower(column),lower($1)) > 0. The private list matches the saved instance name only. The species directory uses OR across name_en, name_ru and latin_name. Percent and underscore are literal and distinct Cyrillic letters remain distinct. q defaults to empty and accepts up to 80 characters. Return all matches for the target collection size. Sort directory results consistently by key before local presentation.

The dashboard sorts by nextDueOn ASC, lower(name) ASC, then id ASC. Use a single consistent SQL snapshot to calculate counts after q and before the status filter. Return all, overdue, today and upcoming totals even when the filtered result is empty.

Return stable codes for 400 INVALID_INPUT, 401 UNAUTHORIZED, 403 FORBIDDEN, 404 NOT_FOUND, 409 STALE_VERSION, DAY_CHANGED, LAST_REQUIRED or NOT_LATEST, 429 RATE_LIMITED, 500 INTERNAL and 503 UNAVAILABLE. Include a safe diagnostic message and optional field-to-validation-key map. Never render server text directly. On network errors show a localized retry action. Disable repeated submits, avoid automatic write retries and reconcile with a fresh read after an ambiguous result. Never deduplicate by name.

## Moscow calendar and concurrent writes

1. Set APP_TIME_ZONE to Europe/Moscow and reject any other value. Use the API clock to generate today, serverNow and nextMidnight from one instant per request. Store business dates as SQL DATE, read them as date-only strings and store operational timestamps in UTC. Do not shift business dates when formatting.
2. Creation writes the plant and first event atomically. Compute lastWateredOn as the maximum event date, nextDueOn as that date plus intervalDays, and deltaDays as nextDueOn minus today. Negative, zero and positive map to overdue, today and upcoming respectively. An early or late event resets the next deadline from its actual day. Missing history is an integrity error, never a valid card. Apply this invariant in the service and restrict direct database writes.
3. On PATCH and DELETE for plants and all journal writes, require a positive X-Plant-Version or return 400. Lock the owner's plant row FOR UPDATE, check ownership and current state, perform the mutation, update updated_at and increment version once per actual change in one transaction. Unchanged values do not advance it. Serialize article and watering edits through the same version.
4. For quick POST validate mode=today against Moscow today first. Return DAY_CHANGED if the displayed day changed. A repeat of the latest event day returns created=false and its event even if the supplied version is stale. Otherwise require matching version or return STALE_VERSION. A manual addition must be later than the latest event and no later than today. Enforce UNIQUE(plant_id, watered_on).
5. Corrections and undo check current version, event ownership and latest position. Missing event returns 404, an older one returns NOT_LATEST. PATCH preserves the event ID and must remain after the previous event. DELETE of the sole event returns LAST_REQUIRED. Deleting a plant removes its events and notes.
6. Invalidate all affected Query keys after a successful mutation. Keep plant summary and private detail keys separate to prevent a summary replacing saved notes. Use q and status in list keys. Read fresh data on focus, reconnect, visible-page minute ticks and the next Moscow midnight. Suppress stale search replies. Treat further spontaneous conflicts as conflicts even after one retry.

## Sessions and operational safeguards

- One owner, no registration. Provision with a CLI using hidden input or stdin. Login matches [a-z0-9._-] with length 3–64. New passwords are 15–128 characters without trimming. Verify supplied credentials with password input length 1–128. Use Argon2id with a unique library salt, at least 19 MiB, two iterations and parallelism one. Return equivalent failures for unknown users. Rotate credentials and revoke all sessions atomically.
- Throttle each client IP after five failed attempts within 15 minutes. Include Retry-After. A bounded in-memory counter with expiration is sufficient for one API process. Trust forwarded addresses only from the known proxy.
- Generate 32 random bytes per session. Store only a SHA-256 digest and a fixed expiration 30 days after issuance. Reject expired and revoked sessions on every check. Clean expired records at successful sign-in and via maintenance. Set __Host-plant_session with Secure, HttpOnly, SameSite=Lax, Path=/ and no Domain. A separate plant_dev cookie is permitted only for local HTTP.
- Require the exact APP_ORIGIN and X-Plant-Request equal to 1 on browser POST, PATCH and DELETE including login. Deny foreign origins and cross-origin credentials. Never mutate via GET. Token values stay out of scripts, public environment variables and client storage.
- Logout revokes the active session and expires its cookie. On protected 401 or logout, cancel requests, clear private caches and drafts, notify other tabs of the same browser and verify access on pageshow before revealing restored views. On a failed logout hide private data and offer retry without claiming revocation.
- Apply a production-tested content security policy, anti-framing, nosniff and restrictive referrer policy. Log a request identifier, route template, response code and latency. Omit cookie headers, query strings, request bodies, private names and notes, secrets and connection strings. See routes.md for server forwarding and cache rules.

## s11 private gardens

Fresh databases use one instance row and distinct account identities. Each active account gets a private garden and a membership. Session lookup supplies the actor. Every collection query uses an explicit garden predicate and transaction-local actor context for RLS. The migration role owns policies. The production API role must never own tables or bypass RLS.

### S11 dispatch retries (ID06)

Domain transactions insert a reference into job_outbox. The relay selects one eligible row using FOR UPDATE SKIP LOCKED. The available_at column is the earliest time the worker can execute the job. It stays fixed across attempts and the queue may receive the job in advance. The retry_at column is the earliest time the relay can try delivery again.

After a send error, the relay commits a delay of 5, 10, 20, 40, 80, 160 and then 300 seconds for each subsequent attempt before surfacing the error to its caller. This keeps other rows eligible. There is no expiry for undelivered intent. Monitor pending rows and their age when enabling the worker. The queue's four execution retries are separate from dispatch retries.

Only a confirmed send removes the row. Losing the database commit after a successful send can cause redelivery. The PostgreSQL adapter accepts a duplicate only when the stored job matches the identifier, kind, resource reference and scheduled time. Workers must still make their own results idempotent and recheck authorization because old queue records may expire.

### Personal export v1

The API commits personal_exports and the export outbox record together with a shared UUID. The consumer processes one job per batch. It locks a pending request, checks active ownership and sets the transaction actor for row-level security. A single SQL statement captures allowlisted fields. Until garden roles exist only sole-member gardens qualify. Completed, replaced and deleted requests cannot be rebuilt on redelivery.

JSON v1 includes profile, preferences, gardens, plants (including Wiki notes) and waterings. CSV uses version, collection, zero-based record number, field path and value. Quoted cells double embedded quotes. Formula-like cells receive a leading apostrophe. Use JSON for exact values and types. Each download checks the active account, request ID and expiration. Both output formats are materialized in memory. Large export performance is still subject to QA11.3.
