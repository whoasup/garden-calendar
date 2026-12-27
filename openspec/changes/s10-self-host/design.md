# Deployment and recovery

## Context

An operator can deploy the web server and API on one domain, upgrade them and restore the private collection.

Prerequisite — s09-release-checks. Read docs/operations.md, docs/qa.md, docs/acceptance.md.

## Goals / Non-Goals

Deliver the behavior in specs/self-hosting/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Build immutable web and API images, run Caddy and PostgreSQL, and run migrations as a separate job. Use a private web-to-API URL for SSR. Do not export the Next.js site as static files.

Make database backup and restore repeatable. Rehearse on an isolated host before touching live services. Keep the previous image pair and a verified pre-upgrade snapshot.

## Risks / Trade-offs

Demonstrate installation, restart, backup, restoration and rollback on staging. Report live deployment separately. Report regressions and keep this change open until the checks pass.
