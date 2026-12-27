# Private server-rendered plant Wiki

## Context

The owner can browse every added plant and edit details in a private Wiki that opens with meaningful server-rendered HTML.

Prerequisite — s07-responsive-dashboard. Read docs/routes.md, docs/localization.md, docs/architecture.md, docs/ux.md, docs/openapi.yaml, docs/database.sql, docs/qa.md.

## Goals / Non-Goals

Deliver the behavior in specs/personal-wiki/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Use one article per plant and the existing plant API. Index, detail and edit are separate server-rendered routes. Extend the detail response and partial update schema with careNotes. Keep large notes out of the list. Reuse the shared form for fields that affect the dashboard.

Use a request-scoped server client and fail closed before rendering personal data. Render actual fields on the server, then hydrate interaction handlers. Keep client navigation and direct page loads consistent. Avoid shared caches of HTML, RSC, API responses or query clients.

## Risks / Trade-offs

Inspect all three initial HTML responses in both locales, then edit, reload, verify dashboard agreement and test cross-session isolation. Report regressions and keep this change open until the checks pass.
