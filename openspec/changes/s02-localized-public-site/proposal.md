# Public project page and languages

## Why

Visitors can understand the product without an account and choose English or Russian before signing in.

## What Changes

- I01 Locale resolution
- I02 Language switch
- L01 Public project overview

## Capabilities

### New Capabilities

- `localized-navigation`: Visitors can understand the product without an account and choose English or Russian before signing in.

### Modified Capabilities

None.

## Impact

Place pages under app/[locale] with next-intl and validate the locale before loading any resources. The public page uses approved example content and never requests the personal collection.

Prerequisite — s01-foundation. Acceptance — Open both landing pages without JavaScript and verify locale selection, public copy and absence of owner data.

## Appearance

Use Catppuccin Latte and Mocha with a first-paint system preference and a persistent device cookie. Cover both palettes in browser checks.
