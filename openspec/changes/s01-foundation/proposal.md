# Development environment

## Why

A developer can reproduce a working local installation and distinguish a database outage from a failed API process.

## What Changes

- F01 Reproducible startup
- F02 Diagnostics

## Capabilities

### New Capabilities

- `runtime-health`: A developer can reproduce a working local installation and distinguish a database outage from a failed API process.

### Modified Capabilities

None.

## Impact

Create a pnpm workspace for web, API and shared schemas. Check configuration on startup and run migrations before dependent services become ready.

Prerequisite — None. Acceptance — Verify clean boot, database outage, recovery and a production build.
