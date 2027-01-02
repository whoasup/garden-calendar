# Shared gardens

## Context

Let users care for multiple gardens together while keeping their personal gardens independent.

## Decisions

Separate account signup from garden acceptance. Store memberships by garden and account. Evaluate expiry on every request. Lock membership changes and append actor, action, target and time in the same transaction. Default new gardens to private.

## Risks and rollback

Before rollout, exercise delegation with two accounts. Disable new entry points on failure. Preserve durable records and rehearse restoring a matched release and backup before schema changes. Never fall back to unscoped reads.
