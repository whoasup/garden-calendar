# Plant collection and schedule

## Context

An owner can manage separate plants with required starting dates and find saved instances by name.

Prerequisite — s04-species-catalog. Read docs/architecture.md, docs/database.sql, docs/ux.md, docs/calendar-cases.json, docs/openapi.yaml.

## Goals / Non-Goals

Deliver the behavior in specs/plant-collection/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Create the plant and its initial watering in one transaction. Read the latest event to derive the deadline. Store a DATE for each event and keep version checks on all changes.

Allow repeated display names and retain owner text in its original language. Deliver a basic dashboard list before s07. Date corrections belong to the history in s06. Provide shared fields for the future Wiki editor.

## Risks / Trade-offs

Create plants both ways, reject an empty date, edit a period and delete one same-name plant safely. Report regressions and keep this change open until the checks pass.
