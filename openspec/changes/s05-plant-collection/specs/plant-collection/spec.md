# Plant collection and schedule

## Purpose

An owner can manage separate plants with required starting dates and find saved instances by name.

## ADDED Requirements

### Requirement: P01 Creation

The system SHALL create each plant with a name, icon, description, interval and mandatory first event.

#### Scenario: P01.1 Same species

- **WHEN** two plants share a name and have distinct periods
- **THEN** two IDs and separate one-event histories exist

#### Scenario: P01.2 Manual creation

- **WHEN** a manual plant with a one-day period and today's date is saved
- **THEN** it survives refresh and is due tomorrow

#### Scenario: P01.3 Mandatory date

- **WHEN** the date is absent, impossible or later than today in Moscow
- **THEN** the form flags the field and direct API calls return 400 without creating a plant

#### Scenario: P01.4 Event failure

- **WHEN** the first event insert fails
- **THEN** neither record remains

### Requirement: P02 Input validation

The system SHALL validate the same constraints in the UI and API.

#### Scenario: P02.1 Boundaries

- **WHEN** the name is 80 characters, the description 2000 and the interval 365
- **THEN** all values are accepted

#### Scenario: P02.2 Invalid values

- **WHEN** a blank name, 81-character name, 2001-character description, unknown icon, 0, 366 or 1.5 days is submitted individually
- **THEN** each invalid submission produces 400 and a field error

#### Scenario: P02.3 Plain text

- **WHEN** the description contains markup
- **THEN** it renders literally without executing

#### Scenario: P02.4 Language change

- **WHEN** the owner changes interface language
- **THEN** entered names and descriptions are unchanged

### Requirement: P03 Search and edit

The system SHALL search names in the database and accept edits only against current versions.

#### Scenario: P03.1 Search

- **WHEN** a plant named Window Ficus exists and the query is a padded uppercase substring of its name
- **THEN** the plant matches and clearing restores the full list

#### Scenario: P03.2 Interval change

- **WHEN** the period changes from seven to five days after a March 10 watering
- **THEN** the due date becomes March 15 without a new event

#### Scenario: P03.3 Conflict

- **WHEN** a second device changed the plant first
- **THEN** the API returns 409 and the draft remains available for comparison

### Requirement: P04 Removal

The system SHALL remove a plant and its history only with explicit confirmation.

#### Scenario: P04.1 Cancel

- **WHEN** the confirmation dialog is dismissed
- **THEN** the plant and history remain intact

#### Scenario: P04.2 Confirm

- **WHEN** one of two same-name plants is deleted
- **THEN** only that plant and its events disappear and its authenticated detail request returns 404
