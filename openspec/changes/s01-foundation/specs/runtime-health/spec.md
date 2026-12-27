# Development environment

## Purpose

A developer can reproduce a working local installation and distinguish a database outage from a failed API process.

## ADDED Requirements

### Requirement: F01 Reproducible startup

The system SHALL support clean installation and repeatable local startup.

#### Scenario: F01.1 Empty database

- **WHEN** a developer follows the README with test configuration
- **THEN** web loads and both API health endpoints return 200

#### Scenario: F01.2 Restart

- **WHEN** the stack restarts with existing volumes
- **THEN** migrations do not repeat applied changes and data survives

### Requirement: F02 Diagnostics

The system SHALL report minimal health information without exposing credentials.

#### Scenario: F02.1 Connection lost

- **WHEN** PostgreSQL stops after startup
- **THEN** live returns 200 and ready returns 503 within three seconds

#### Scenario: F02.2 Recovery

- **WHEN** connectivity returns
- **THEN** readiness returns 200 without rebuilding

#### Scenario: F02.3 Invalid configuration

- **WHEN** database credentials are absent or the time zone is invalid
- **THEN** startup fails with the field name and no secret value
