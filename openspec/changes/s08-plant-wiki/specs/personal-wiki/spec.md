# Private server-rendered plant Wiki

## Purpose

The owner can browse every added plant and edit details in a private Wiki that opens with meaningful server-rendered HTML.

## ADDED Requirements

### Requirement: K01 Personal index

The system SHALL show exactly the owner's saved plants in a searchable private Wiki.

#### Scenario: K01.1 Initial visit

- **WHEN** the owner has two plants of one species and one manual plant
- **THEN** the index shows three links with distinct IDs and no unadded species

#### Scenario: K01.2 Search

- **WHEN** a saved name substring is submitted in the Wiki
- **THEN** the HTML includes the matching plants and the query survives a language switch

#### Scenario: K01.3 Empty collection

- **WHEN** the owner has no plants
- **THEN** a localized empty view offers a link to the dashboard add flow

#### Scenario: K01.4 Navigation

- **WHEN** the owner follows a card link or an index result
- **THEN** the entry opens at the same stable plant ID

### Requirement: K02 Server rendering

The system SHALL deliver the index, entry and populated editor in the authorized HTML response.

#### Scenario: K02.1 Index HTML

- **WHEN** a signed-in browser requests the Wiki without executing scripts
- **THEN** matching names and working detail links are visible in the HTML document

#### Scenario: K02.2 Detail HTML

- **WHEN** an authorized direct request reads an entry before hydration
- **THEN** the HTML contains the saved name, description, notes, period, last and next watering dates and an edit link

#### Scenario: K02.3 Edit HTML

- **WHEN** a signed-in owner opens the edit URL before hydration
- **THEN** the input values and plain text notes are present in accessible controls and submission is disabled until ready

#### Scenario: K02.4 Missing plant

- **WHEN** a signed-in visitor opens a deleted or malformed plant ID
- **THEN** a localized 404 page offers return navigation and no previous plant data

#### Scenario: K02.5 Unavailable API

- **WHEN** the internal request for a private entry fails
- **THEN** a localized retry view appears without cached private data or a misleading empty collection

### Requirement: K03 Shared editor

The system SHALL save editable details and care notes on the same plant used by the dashboard.

#### Scenario: K03.1 Shared fields

- **WHEN** an owner edits name, description, icon and interval and saves
- **THEN** the same ID displays updated fields on the detail page, index and dashboard and the next deadline reflects the new period

#### Scenario: K03.2 Private notes

- **WHEN** the owner saves up to 10000 characters with markup and line breaks
- **THEN** notes render as escaped text with line breaks on the entry, survive a language switch and are absent from list payloads

#### Scenario: K03.3 Validation

- **WHEN** a note exceeds 10000 characters
- **THEN** both clients and API reject the input without losing the local draft

#### Scenario: K03.4 Conflict

- **WHEN** a watering changes the version while the editor is open
- **THEN** saving returns 409 and the owner can compare their draft with fresh data before an explicit retry

#### Scenario: K03.5 Cancel

- **WHEN** an owner cancels an edited form and confirms discard
- **THEN** the detail view opens with unchanged data

#### Scenario: K03.6 Other edits

- **WHEN** a dashboard edit omits careNotes
- **THEN** the original notes remain intact

### Requirement: K04 Private rendering boundary

The system SHALL prevent private content from reaching unauthorized visitors or shared caches.

#### Scenario: K04.1 Guest deep link

- **WHEN** a signed-out visitor requests an index, detail or edit URL
- **THEN** login opens in the correct language and the response includes no plant content

#### Scenario: K04.2 Cache isolation

- **WHEN** an authenticated request is followed by a guest request for the same HTML or RSC resource
- **THEN** private responses prohibit storage and the second response reveals no owner content

#### Scenario: K04.3 Deleted entry

- **WHEN** a plant is deleted from the dashboard
- **THEN** its article disappears from the index and an authenticated direct visit returns 404

#### Scenario: K04.4 Session expires

- **WHEN** the session expires during editing
- **THEN** the save fails with 401, the in-memory draft is cleared and login opens without placing form content in the URL
