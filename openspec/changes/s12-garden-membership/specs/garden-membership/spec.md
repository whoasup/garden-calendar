## ADDED Requirements

### Requirement: GM01 Invitations

The system SHALL support creating gardens and joining by single-use invitation.

#### Scenario: GM01.1 Invitations

- **WHEN** a user accepts a garden invitation
- **THEN** the switcher lists both private and shared gardens with independent counts.

### Requirement: GM02 Roles

The system SHALL apply the role matrix in docs/ROADMAP.md on the server.

#### Scenario: GM02.1 Roles

- **WHEN** a helper logs watering and tries to edit a plant while a viewer tries to water
- **THEN** only the helper watering succeeds and only the owner can delete the garden.

### Requirement: GM03 Delegation

The system SHALL allow owners and garden admins to delegate plant care temporarily.

#### Scenario: GM03.1 Delegation

- **WHEN** a substitute reaches the end of their grant
- **THEN** further writes fail and the original assignment resumes.

### Requirement: GM04 Collaboration

The system SHALL provide member comments, mentions and an activity log.

#### Scenario: GM04.1 Collaboration

- **WHEN** a member comments on a plant and later loses membership
- **THEN** remaining members see attribution and the former member cannot read the thread or activity.
