## ADDED Requirements

### Requirement: CW01 Procedures

The system SHALL support watering, feeding, repotting, misting, pruning, pest treatment and custom garden types.

#### Scenario: CW01.1 Procedures

- **WHEN** a member completes a one-off pruning and recurring feeding for one plant
- **THEN** each history records its actor and date and only feeding gains a new deadline while watering stays unchanged.

### Requirement: CW02 Today

The system SHALL show assigned and unassigned due work across accessible gardens with one-tap watering.

#### Scenario: CW02.1 Today

- **WHEN** a user changes from desktop sidebar to mobile bottom navigation
- **THEN** Today shows equivalent overdue and due tasks with garden labels and read-only access respected.

### Requirement: CW03 Offline

The system SHALL provide an installable standalone PWA with cached plants, history and pending completions.

#### Scenario: CW03.1 Offline

- **WHEN** two devices complete the same occurrence offline and reconnect after midnight
- **THEN** one event retains the original date and both queues show the resolved result.

### Requirement: CW04 Revocation

The system SHALL isolate local data and keep editing online only.

#### Scenario: CW04.1 Revocation

- **WHEN** a helper reconnects after access expires
- **THEN** pending writes are rejected visibly, cached garden data is cleared and logout leaves no data visible to another account.
