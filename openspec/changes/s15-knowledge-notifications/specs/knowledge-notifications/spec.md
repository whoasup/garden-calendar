## ADDED Requirements

### Requirement: KN01 Knowledge

The system SHALL provide a shared species directory with authored articles and care tips.

#### Scenario: KN01.1 Knowledge

- **WHEN** an author publishes an article for a species then withdraws it
- **THEN** other local accounts see the attributed article only while published and private Wiki notes never appear.

### Requirement: KN02 Inbox

The system SHALL provide unread counts for invitations, assignments, comments, mentions, upcoming and overdue care.

#### Scenario: KN02.1 Inbox

- **WHEN** a recipient reads a notification on another device
- **THEN** the count updates on refresh and revoked targets reveal no private details.

### Requirement: KN03 Channels

The system SHALL support optional Web Push and Telegram with event preferences, quiet hours and server switches.

#### Scenario: KN03.1 Channels

- **WHEN** a reminder becomes due during quiet hours and a worker retries
- **THEN** delivery waits until quiet hours end, disabled channels stay silent and the inbox remains usable without external services.

### Requirement: KN04 Telegram

The system SHALL support linking, unlinking, daily summaries and completion from the bot.

#### Scenario: KN04.1 Telegram

- **WHEN** a linked user repeats a completion already recorded in the PWA
- **THEN** history contains one event and subsequent unlinked or unauthorized callbacks fail.
