# Responsive dashboard

## Purpose

Owners can identify overdue and due plants, filter cards and log watering on any screen size.

## ADDED Requirements

### Requirement: D01 Calendar

The system SHALL derive status from Moscow calendar dates regardless of device locale.

#### Scenario: D01.1 Today

- **WHEN** the latest event is March 10, interval seven and today March 17
- **THEN** a due-today label, icon and March 17 deadline appear

#### Scenario: D01.2 Overdue

- **WHEN** Moscow enters March 18 while the page is open online
- **THEN** the visible page shows one day overdue within a minute

#### Scenario: D01.3 Upcoming

- **WHEN** two days remain
- **THEN** the card shows a date and a localized two-day label

#### Scenario: D01.4 Travel

- **WHEN** two devices in Hanoi and Moscow observe March 17 at 22:00 UTC
- **THEN** both calculate March 18 and the same status

### Requirement: D02 Filters

The system SHALL order cards by urgency and show counts for search matches.

#### Scenario: D02.1 Stable order

- **WHEN** several plants share a date
- **THEN** case-insensitive name and then ID break ties

#### Scenario: D02.2 Combined filters

- **WHEN** three names match and one is overdue under the overdue filter
- **THEN** one card is visible and the totals show three matches with one overdue

#### Scenario: D02.3 After watering

- **WHEN** the final due-today card is watered
- **THEN** counts update and an empty state and undo remain available

### Requirement: D03 Responsive cards

The system SHALL keep actions available from 320 CSS pixels through desktop.

#### Scenario: D03.1 Small phone

- **WHEN** a 320-pixel screen shows an unbroken 80-character name
- **THEN** text wraps and the action remains visible without horizontal page scrolling

#### Scenario: D03.2 Wide desktop

- **WHEN** the viewport is 1920 pixels wide
- **THEN** a bounded card grid displays direct actions

#### Scenario: D03.3 Keyboard

- **WHEN** the user opens and closes a form by keyboard
- **THEN** focus is visible, trapped while open and restored on close

#### Scenario: D03.4 Without color

- **WHEN** colors cannot be distinguished
- **THEN** icons and text convey status and each quick action identifies its plant

### Requirement: D04 Data states

The system SHALL distinguish initial loading, empty data, empty filters and failure.

#### Scenario: D04.1 First login

- **WHEN** the collection is empty without filters
- **THEN** the owner can add a first plant

#### Scenario: D04.2 No results

- **WHEN** search finds no match
- **THEN** clear and create-from-query actions are available

#### Scenario: D04.3 Offline

- **WHEN** a list request fails
- **THEN** retry appears and cached results are marked stale without false success
