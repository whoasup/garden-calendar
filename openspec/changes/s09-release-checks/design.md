# End-to-end release checks

## Context

The owner can complete all public and private journeys in either supported language before deployment.

Prerequisite — s08-plant-wiki. Read docs/qa.md, docs/acceptance.md, docs/routes.md, docs/openapi.yaml.

## Goals / Non-Goals

Deliver the behavior in specs/release-quality/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Run a production build against an isolated PostgreSQL instance with an injectable test-only clock. Use separate browser contexts for owner and visitor. Never expose an HTTP route for setting server time.

Store redacted evidence. Distinguish failures from environmental blockers. Include contract enforcement, translation coverage, accessibility and private SSR in release checks.

## Risks / Trade-offs

Produce a passing CI run and evidence for s01 through s09 without hidden skips. Report regressions and keep this change open until the checks pass.
