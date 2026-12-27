# Quick watering and history

## Purpose

Owners need to log watering once, review dates and undo a mistake while preserving a meaningful schedule.

## ADDED Requirements

### Requirement: W01 One-tap watering

The system SHALL record today in Moscow with one action.

#### Scenario: W01.1 Ordinary watering

- **WHEN** the latest watering was March 10, interval seven, and the owner taps Water on March 19
- **THEN** one event is added, the next due date is March 26 and Watered today is disabled

#### Scenario: W01.2 Two devices

- **WHEN** two clients record today concurrently
- **THEN** one event is created and the version increments once

#### Scenario: W01.3 Midnight

- **WHEN** a quick request carries yesterday's date
- **THEN** the API returns 409 DAY_CHANGED without inserting and the client refreshes the day

#### Scenario: W01.4 Lost reply

- **WHEN** the write succeeds but the response is lost
- **THEN** rereading shows exactly one event

### Requirement: W02 History

The system SHALL display newest dates first and allow a missed latest event.

#### Scenario: W02.1 Past day

- **WHEN** the last watering was May 5, today is May 10 and May 8 is recorded
- **THEN** history shows May 8 then May 5 and the due date follows May 8

#### Scenario: W02.2 Invalid day

- **WHEN** a new event predates the latest one or lies in the future
- **THEN** the request fails without an insert and explains the issue

#### Scenario: W02.3 Repeat

- **WHEN** the latest day is submitted again
- **THEN** event count and version are unchanged

### Requirement: W03 Corrections

The system SHALL preserve at least one event and change only the latest.

#### Scenario: W03.1 Undo

- **WHEN** March 19 is undone after the previous watering on March 10
- **THEN** March 10 and its deadline are restored

#### Scenario: W03.2 Only event

- **WHEN** the sole event has an incorrect date
- **THEN** deletion returns 409 LAST_REQUIRED and a valid correction succeeds

#### Scenario: W03.3 Stale undo

- **WHEN** a newer event was recorded on another device
- **THEN** canceling the old event returns 409 without changing the latest one

#### Scenario: W03.4 Invalid order

- **WHEN** the latest date would move onto or before its predecessor
- **THEN** the operation fails and both dates survive
