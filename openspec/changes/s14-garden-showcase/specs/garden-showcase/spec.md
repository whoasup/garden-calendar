## ADDED Requirements

### Requirement: MS01 Images

The system SHALL support cropped avatars, covers and plant photos with size limits, compression, thumbnails and metadata removal.

#### Scenario: MS01.1 Images

- **WHEN** a user uploads a geotagged image and an oversized file
- **THEN** the displayed versions contain no GPS data and the oversized upload fails safely.

### Requirement: MS02 Storage

The system SHALL allow administrators to migrate between local and S3-compatible storage in either direction.

#### Scenario: MS02.1 Storage

- **WHEN** a transfer fails checksum verification
- **THEN** existing URLs still serve the source and a successful retry preserves access rules.

### Requirement: MS03 Visibility

The system SHALL offer opt-in profiles and owner-published garden and plant links for signed-in local users.

#### Scenario: MS03.1 Visibility

- **WHEN** a local nonmember opens a shared link before and after withdrawal
- **THEN** only published fields appear initially and withdrawal blocks both page and media while anonymous access always fails.

### Requirement: MS04 Views

The system SHALL provide grid, list and compact collection layouts.

#### Scenario: MS04.1 Views

- **WHEN** a user switches layouts after applying a filter
- **THEN** the same plants and permitted actions remain available with photo or icon fallback.
