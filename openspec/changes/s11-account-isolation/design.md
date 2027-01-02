# Private accounts

## Context

Allow independent users to join a server with separate private gardens.

## Decisions

Initialize a versioned PostgreSQL baseline on an empty database. Stop safely on an unsupported schema without modifying it. Do not import pre-s11 records or maintain old routes. An operator obtains a single-use CLI token to open setup. Create the first administrator, private garden and server defaults and consume the token in one transaction. Disable setup after success. Scope plant, history, search, count and Wiki queries by membership.

## Risks and rollback

Before rollout, exercise isolation with two accounts. Disable new entry points on failure. Preserve durable records and rehearse restoring a matched release and backup before schema changes. Never fall back to unscoped reads.

## Target architecture for s11–s15

### Modules and contracts

Keep a modular NestJS monolith. Start with auth, users, sessions, invitations, gardens, plants, administration and audit. Add care, media, knowledge and notifications with their respective epics. Keep Next.js, strict TypeScript, next-intl, TanStack Query and Form, shadcn/ui and Tailwind. Use REST under /api/v1, OpenAPI 3.1 and shared Zod contracts. Document pagination, filters, stable error codes and idempotency keys scoped to actor and operation. Check resource permissions even on retries.

### Persistence and access

Use Drizzle ORM with PostgreSQL 17, reviewed SQL migrations and explicit SQL for locks where needed. Keep Argon2id and PostgreSQL sessions with Secure, HttpOnly, SameSite cookies. NestJS checks permissions and PostgreSQL row-level security enforces isolation on private data. Plants belong to gardens. Set authenticated actor context locally inside each transaction on its own pooled connection. Deny access without context. Keep migration ownership separate from runtime and worker roles without BYPASSRLS.

### Background jobs

Inject an application-owned JobQueue interface into the outbox relay. Keep pg-boss imports and worker bindings inside the infrastructure adapter. Pass a stable job ID, job kind, resource reference and earliest execution time. Acknowledge outbox entries only after durable enqueue. Applications handle retries idempotently. A future Redis and BullMQ adapter must pass the same contract tests. Ship only the PostgreSQL adapter in s11.

Use pg-boss for exports, delayed deletion, maintenance, then photo processing and notification delivery. Commit durable work intent with domain changes through a transactional outbox. Relay committed entries to pg-boss with stable IDs. Handle duplicate delivery and recheck permissions and cancellation before work. Pass references only. Bound concurrency and retries and monitor queue age, failures and database load.

PostgreSQL already runs in Compose. Redis with BullMQ would add another persistent service and still need reliable handoff from PostgreSQL. Revisit if measured queue contention affects interactive queries or independent queue scaling becomes necessary.

### Configuration

Use environment variables for infrastructure settings, Docker secrets for credentials and encryption keys, PostgreSQL for editable preferences and encrypted columns for editable integration secrets. Redact secrets in APIs and logs. Keep local and S3-compatible media behind the same storage interface from s14.

## Interview decisions

### Admission and credentials

The setup wizard consumes the operator token and captures instance name, language, time zone and signup policy. Integrations are optional. Enforce the user cap and one private garden per account transactionally. Support four mutually exclusive local modes. Rate-limit applications and allow a review reason. Store personal invitations as revocable single-use grants with expiry and optional verified email binding. Garden participation requires separate consent in s12. No reusable links.

Use issuer and subject as the OIDC identity key. Require explicit authenticated linking. Enforce configured group restrictions and server policy on first login. Keep local access available by default. Support verified email as an alternative login and optional SMTP confirmation. Keep TOTP voluntary even for administrators. Show ten recovery codes once for copying or downloading. Hash each independently.

Use PostgreSQL device sessions and HttpOnly, Secure, SameSite cookies. Support remember-me, temporary login blocks and revocation of one or all devices. Require recent authentication for password, email, factor, provider, account deletion, garden deletion and critical server changes. Proposed configurable defaults pending calibration are a 15-character password minimum, 24-hour normal and 30-day remembered sessions, five-minute confirmation window, 72-hour invitations and 90-day audit retention.

Email recovery links expire in 30 minutes. Without SMTP an administrator can issue a single-use reset link. Users choose their own passwords. Provide no impersonation endpoint. Keep CLI recovery for administrator password reset, OIDC outage and explicit emergency factor removal. Record attempts, new devices, login outcomes, security changes and administrative actions with configurable retention and suspicious activity alerts.

### Profile and administration

Store unique username, display name, optional private email, bio and joined date. Provide field visibility, search visibility, activity visibility, invitation preferences and a viewer preview. Sync EN/RU, Latte/Mocha/system theme, date and time formats, first weekday and user time zone. Server zone initializes new gardens. Garden zone controls deadlines and overdue dates. Personal zone controls display and quiet hours. Keep instants in UTC and calendar dates separate.

Administrators search, create, block, grant or revoke roles, terminate sessions, manage invitations, review applications and set limits and security policies. Prevent concurrent loss of the last active administrator through blocking, demotion, freezing or deletion. Support instance branding text, welcome message, locale, time zone, SMTP and OIDC settings. Show version, database health, disk usage, account counts, sanitized errors, integration checks, backup status and update notices. Support maintenance mode. Keep upgrades and restore in Docker and CLI.

### Data lifecycle

Keep export downloads owner-scoped and recheck access when serving them. Version the schema for future portability. Include ZIP media and articles when available. Freezing hides the profile and publications, ends sessions and preserves an authenticated reactivation path. Confirm deletion with fresh authentication, offer cancellation for 30 days and recheck eligibility under lock before purging personal gardens and files. Maintain a minimal durable deletion ledger independently of the restored snapshot. Reapply it before reopening service and fail closed if reconciliation is incomplete. Never re-enable revoked sessions from backups.

### Follow-up scope

- s12 adds preferred garden, invitation controls, server limits on gardens and plants, aggregate counts, ownership transfer before deletion and anonymized shared care history.
- s13 adds start page, card density, layout, dashboard widgets, accent colors and feature switches.
- s14 adds logos, avatars, growing experience, interests, favorite species, optional region, growing conditions, published plant counts, privacy preview for showcases, storage tests, quotas, reporting and moderation audit.
- s15 adds publication counts, integration controls, article and comment moderation, visibility restrictions and author choice of removal, anonymous retention or transfer with recipient consent. Preserve private garden boundaries throughout.

### Local second factor and device controls

Use /{locale}/security after session verification. Keep enrollment data in client memory and issue a QR locally. Encrypt the TOTP seed with AES-256-GCM under an operator-managed key and bind it to the account. Require password verification for setup, confirmation, rotation and removal, plus a fresh factor for an enrolled account. Serialize proof consumption on the account row. Store only hashes of random 128-bit recovery codes. Revoke other sessions on enrollment and removal. Use random public device IDs independent of cookie hashes. Do not expose raw agent strings or bearer tokens. Treat device labels as hints. The current account can end individual sessions or all its sessions.
