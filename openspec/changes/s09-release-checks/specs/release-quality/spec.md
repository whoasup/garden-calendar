# End-to-end release checks

## Purpose

The owner can complete all public and private journeys in either supported language before deployment.

## ADDED Requirements

### Requirement: Q01 End-to-end journey

The system SHALL support the complete owner journey from phone and desktop.

#### Scenario: Q01.1 Two devices

- **WHEN** the owner creates and waters on a phone and focuses the desktop
- **THEN** the desktop shows one matching event and fresh details

#### Scenario: Q01.2 Clean installation

- **WHEN** CI starts from an empty database
- **THEN** migration, guest landing, login, creation, search, watering, undo, Wiki edit, deletion and logout succeed in order

### Requirement: Q02 Release checks

The system SHALL detect contract, accessibility and latency regressions.

#### Scenario: Q02.1 Contract break

- **WHEN** an API response includes a timestamp in place of a calendar date
- **THEN** contract tests block release

#### Scenario: Q02.2 Latency

- **WHEN** 100 warmed list requests run with 500 plants and 10000 events
- **THEN** the 95th percentile stays at or below 500 milliseconds

#### Scenario: Q02.3 Accessibility

- **WHEN** landing, login, dashboard, Wiki and forms are exercised in both languages
- **THEN** no serious or critical automated violations remain and manual keyboard navigation succeeds

#### Scenario: Q02.4 Language coverage

- **WHEN** the full route matrix runs for en and ru
- **THEN** no missing messages, raw keys, hydration warnings or wrong-locale server content are observed

#### Scenario: Q02.5 Privacy regression

- **WHEN** a guest receives any owner fixture marker in public or protected responses
- **THEN** release is blocked
