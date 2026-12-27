# Bilingual species directory

## Context

Owners can find a species by its English, Russian or Latin name or start a personal plant manually.

Prerequisite — s03-owner-session. Read docs/species.json, docs/localization.md, docs/ux.md, docs/openapi.yaml, docs/database.sql.

## Goals / Non-Goals

Deliver the behavior in specs/species-catalog/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Seed sixteen species by stable key. Search both common names and the Latin name in PostgreSQL, independent of the interface locale.

The picker copies a localized name and icon into a draft. Manual creation leaves speciesKey null. Do not prescribe a watering interval or let normal edits mutate the directory. Debounce for 250 ms and cancel superseded queries.

## Risks / Trade-offs

Seed twice, search in both languages and open a manual draft with the directory offline. Report regressions and keep this change open until the checks pass.
