# Bilingual species directory

## Purpose

Owners can find a species by its English, Russian or Latin name or start a personal plant manually.

## ADDED Requirements

### Requirement: C01 Directory

The system SHALL provide an authenticated built-in catalog without external APIs.

#### Scenario: C01.1 Initial load

- **WHEN** migration and repeated seed run against an empty database
- **THEN** sixteen unique species exist and the collection is empty

#### Scenario: C01.2 Species search

- **WHEN** a user searches for the Russian term for ficus in either locale or types elastica
- **THEN** the first query matches three species and the second returns the rubber plant

#### Scenario: C01.3 Literal search

- **WHEN** a query contains a percent sign or underscore
- **THEN** the character does not act as a wildcard

#### Scenario: C01.4 Bilingual lookup

- **WHEN** a Russian interface user searches for Rubber plant
- **THEN** the result includes the Russian common name and matching Latin name

### Requirement: C02 Creation options

The system SHALL support selection and an independent manual path.

#### Scenario: C02.1 From catalog

- **WHEN** the owner selects a species
- **THEN** the draft contains an editable localized name and icon plus the stable species key

#### Scenario: C02.2 No match

- **WHEN** the owner chooses manual entry after an unmatched search
- **THEN** the draft keeps the typed name without species linkage

#### Scenario: C02.3 Directory outage

- **WHEN** loading fails
- **THEN** retry and manual entry remain available and existing input survives
