# Private server-rendered plant Wiki

## Why

The owner can browse every added plant and edit details in a private Wiki that opens with meaningful server-rendered HTML.

## What Changes

- K01 Personal index
- K02 Server rendering
- K03 Shared editor
- K04 Private rendering boundary

## Capabilities

### New Capabilities

- `personal-wiki`: The owner can browse every added plant and edit details in a private Wiki that opens with meaningful server-rendered HTML.

### Modified Capabilities

None.

## Impact

Use one article per plant and the existing plant API. Index, detail and edit are separate server-rendered routes. Extend the detail response and partial update schema with careNotes. Keep large notes out of the list. Reuse the shared form for fields that affect the dashboard.

Prerequisite — s07-responsive-dashboard. Acceptance — Inspect all three initial HTML responses in both locales, then edit, reload, verify dashboard agreement and test cross-session isolation.
