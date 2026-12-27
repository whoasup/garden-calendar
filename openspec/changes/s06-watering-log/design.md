# Quick watering and history

## Context

Owners need to log watering once, review dates and undo a mistake while preserving a meaningful schedule.

Prerequisite — s05-plant-collection. Read docs/architecture.md, docs/ux.md, docs/calendar-cases.json, docs/openapi.yaml.

## Goals / Non-Goals

Deliver the behavior in specs/watering-log/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Lock the parent plant for each journal mutation. Validate the displayed Moscow day on quick writes. Repeated submissions for the latest day return an existing result.

Use the event ID and returned version for undo. Keep the newest event editable and the initial date correctable. Reload authoritative state after ambiguous network outcomes.

## Risks / Trade-offs

Verify concurrent taps, sole-date correction, both undo paths and reload consistency. Report regressions and keep this change open until the checks pass.
