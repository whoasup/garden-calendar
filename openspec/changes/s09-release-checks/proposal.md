# End-to-end release checks

## Why

The owner can complete all public and private journeys in either supported language before deployment.

## What Changes

- Q01 End-to-end journey
- Q02 Release checks

## Capabilities

### New Capabilities

- `release-quality`: The owner can complete all public and private journeys in either supported language before deployment.

### Modified Capabilities

None.

## Impact

Run a production build against an isolated PostgreSQL instance with an injectable test-only clock. Use separate browser contexts for owner and visitor. Never expose an HTTP route for setting server time.

Prerequisite — s08-plant-wiki. Acceptance — Produce a passing CI run and evidence for s01 through s09 without hidden skips.
