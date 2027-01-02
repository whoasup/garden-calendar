# Shared knowledge and notifications

## Context

Share care experience across the server and deliver actionable reminders through channels chosen by each user.

## Decisions

Deliver publishing and notifications as separate milestones. Link articles to catalog species. Keep private Wiki data separate. Use a PostgreSQL outbox with recipient, occurrence and channel deduplication. Recheck authorization before delivery. Store integration credentials server-side and use expiring one-use Telegram bindings.

## Risks and rollback

Before rollout, exercise channels with two accounts. Disable new entry points on failure. Preserve durable records and rehearse restoring a matched release and backup before schema changes. Never fall back to unscoped reads.
