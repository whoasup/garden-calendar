# Public project page and languages

## Context

Visitors can understand the product without an account and choose English or Russian before signing in.

Prerequisite — s01-foundation. Read docs/routes.md, docs/ux.md, docs/localization.md, docs/qa.md.

## Goals / Non-Goals

Deliver the behavior in specs/localized-navigation/spec.md. Keep subsequent changes independent. Preserve all previously accepted scenarios.

## Decisions

Place pages under app/[locale] with next-intl and validate the locale before loading any resources. The public page uses approved example content and never requests the personal collection.

Resolve root visits using the saved preference, then Accept-Language, then English. Explicit URL prefixes take priority. Give each language its own server-rendered HTML, metadata and alternate links. Use a localized login shell until s03. Keep private application paths out of public previews.

## Risks / Trade-offs

Open both landing pages without JavaScript and verify locale selection, public copy and absence of owner data. Report regressions and keep this change open until the checks pass.

## Appearance

Use Catppuccin Latte and Mocha with a first-paint system preference and a persistent device cookie. Cover both palettes in browser checks.
