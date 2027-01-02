# Today and offline care

## Why

Give each user a daily view of care across gardens, even with intermittent connectivity.

## What Changes

- CW01 Procedures — support watering, feeding, repotting, misting, pruning, pest treatment and custom garden types.
- CW02 Today — show assigned and unassigned due work across accessible gardens with one-tap watering.
- CW03 Offline — provide an installable standalone PWA with cached plants, history and pending completions.
- CW04 Revocation — isolate local data and keep editing online only.

## Capabilities

### New Capabilities

- `care-workspace` — Give each user a daily view of care across gardens, even with intermittent connectivity.

### Modified Capabilities

None in the accepted baseline. Reconcile open deltas before implementation.

## Impact

Depends on s12. Review NestJS authorization, PostgreSQL migrations, shared contracts, Next.js routes and operator documentation. See [delivery constraints](../../../docs/ROADMAP.md).
