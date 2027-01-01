# Today and offline care

## Context

Give each user a daily view of care across gardens, even with intermittent connectivity.

## Decisions

Keep Moscow calendar dates and the existing watering history. Use stable occurrence IDs and unique operation IDs. Persist a per-account IndexedDB queue. Recheck membership and occurrence on reconnect. Surface conflicts instead of moving actions to another day. Cache the shell separately from private local data.

## Risks and rollback

Before rollout, exercise offline with two accounts. Disable new entry points on failure. Preserve durable records and rehearse restoring a matched release and backup before schema changes. Never fall back to unscoped reads.
