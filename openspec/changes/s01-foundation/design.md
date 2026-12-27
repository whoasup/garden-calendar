# Development environment

## Context

A developer can reproduce a working local installation and distinguish a database outage from a failed API process.

Prerequisite — None. Read docs/architecture.md, docs/qa.md, docs/openapi.yaml.

## Goals / Non-Goals

Deliver the behavior in specs/runtime-health/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Create a pnpm workspace for web, API and shared schemas. Check configuration on startup and run migrations before dependent services become ready.

Serve a temporary English shell until s02. Keep production secrets out of the repository. Use a short readiness query with a two-second timeout. Isolate test databases from development and production.

## Risks / Trade-offs

Verify clean boot, database outage, recovery and a production build. Report regressions and keep this change open until the checks pass.
