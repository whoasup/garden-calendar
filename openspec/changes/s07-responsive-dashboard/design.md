# Responsive dashboard

## Context

Owners can identify overdue and due plants, filter cards and log watering on any screen size.

Prerequisite — s06-watering-log. Read docs/routes.md, docs/ux.md, docs/localization.md, docs/qa.md.

## Goals / Non-Goals

Deliver the behavior in specs/watering-dashboard/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Return counts and items from a consistent database snapshot. Apply search before counts and status after counts. Bound the content width and preserve cards at every breakpoint.

Use the server clock to refresh on Moscow midnight, focus, reconnect and every minute while visible. Preserve accessible undo after a card leaves its filter.

## Risks / Trade-offs

Verify 320, 390, 768, 1024, 1440 and 1920 pixel views in both languages and cross Moscow midnight. Report regressions and keep this change open until the checks pass.
