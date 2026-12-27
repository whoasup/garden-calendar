# Deployment and recovery

## Purpose

An operator can deploy the web server and API on one domain, upgrade them and restore the private collection.

## ADDED Requirements

### Requirement: R01 Deployment

The system SHALL run the application over HTTPS with internal services isolated.

#### Scenario: R01.1 Clean server

- **WHEN** an operator follows the runbook on a clean host
- **THEN** the public page, login, empty dashboard, directory and private Wiki work in both languages

#### Scenario: R01.2 Network boundary

- **WHEN** published application ports are inspected
- **THEN** only 80 and 443 are public, HTTP redirects to HTTPS and database and app ports are private

#### Scenario: R01.3 Restart

- **WHEN** containers are recreated with volumes retained
- **THEN** owner, languages, plants, Wiki notes and history survive

#### Scenario: R01.4 SSR path

- **WHEN** the deployed Wiki receives a direct HTTPS request
- **THEN** the internal API authenticates it and no internal URL or token appears in the document

### Requirement: R02 Disaster recovery

The system SHALL support verified restoration and release rollback.

#### Scenario: R02.1 Restore

- **WHEN** a snapshot is loaded into a fresh database and sessions are revoked
- **THEN** after login, plant count, notes, watering dates, descriptions and intervals match

#### Scenario: R02.2 Failed migration

- **WHEN** an upgrade migration fails on staging
- **THEN** incompatible services receive no traffic and the previous release is restored successfully
