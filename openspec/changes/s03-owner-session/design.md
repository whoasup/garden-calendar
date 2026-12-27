# Login and owner sessions

## Context

One pre-provisioned owner can sign in on several devices while visitors cannot read any private content.

Prerequisite — s02-localized-public-site. Read docs/architecture.md, docs/database.sql, docs/routes.md, docs/openapi.yaml, docs/ux.md.

## Goals / Non-Goals

Deliver the behavior in specs/owner-session/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Provision one owner via a CLI with a non-echoing password prompt. Use an opaque host-only cookie and PostgreSQL session records. Keep the API protected by default.

Check the session on the server before protected rendering. Share a server-only API client across private page modules. Add a minimal protected dashboard here. Bind return navigation to validated local destinations. A network failure must never look like successful logout.

## Risks / Trade-offs

Verify login and logout in both languages, revocation, two devices and rejection of stale sessions. Report regressions and keep this change open until the checks pass.
