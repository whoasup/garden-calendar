# Shared knowledge and notifications

## Why

Share care experience across the server and deliver actionable reminders through channels chosen by each user.

## What Changes

- KN01 Knowledge — provide a shared species directory with authored articles and care tips.
- KN02 Inbox — provide unread counts for invitations, assignments, comments, mentions, upcoming and overdue care.
- KN03 Channels — support optional Web Push and Telegram with event preferences, quiet hours and server switches.
- KN04 Telegram — support linking, unlinking, daily summaries and completion from the bot.

## Capabilities

### New Capabilities

- `knowledge-notifications` — Share care experience across the server and deliver actionable reminders through channels chosen by each user.

### Modified Capabilities

None in the accepted baseline. Reconcile open deltas before implementation.

## Impact

Depends on s14. Review NestJS authorization, PostgreSQL migrations, shared contracts, Next.js routes and operator documentation. See [delivery constraints](../../../docs/ROADMAP.md).
