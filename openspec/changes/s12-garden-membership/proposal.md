# Shared gardens

## Why

Let users care for multiple gardens together while keeping their personal gardens independent.

## What Changes

- GM01 Invitations — support creating gardens and joining by single-use invitation.
- GM02 Roles — apply the role matrix in docs/ROADMAP.md on the server.
- GM03 Delegation — allow owners and garden admins to delegate plant care temporarily.
- GM04 Collaboration — provide member comments, mentions and an activity log.

## Capabilities

### New Capabilities

- `garden-membership` — Let users care for multiple gardens together while keeping their personal gardens independent.

### Modified Capabilities

None in the accepted baseline. Reconcile open deltas before implementation.

## Impact

Depends on s11. Review NestJS authorization, PostgreSQL migrations, shared contracts, Next.js routes and operator documentation. See [delivery constraints](../../../docs/ROADMAP.md).
