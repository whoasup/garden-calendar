## ADDED Requirements

### Requirement: ID01 Fresh installation

The system SHALL initialize exactly one first administrator and private garden using a single-use setup token.

#### Scenario: ID01.1 Fresh installation

- **WHEN** the operator completes setup on an empty database with a valid CLI token and restarts the server
- **THEN** one administrator and one private garden exist and setup is closed

#### Scenario: ID01.2 Concurrent setup

- **WHEN** two setup requests present the same valid token concurrently
- **THEN** only one succeeds and replay cannot create another administrator or garden

### Requirement: ID02 Registration

The system SHALL support admin creation, invitation by default, approval and open signup.

#### Scenario: ID02.1 Registration

- **WHEN** two clients redeem one valid registration link concurrently
- **THEN** exactly one account and private garden are created and expired links fail.

### Requirement: ID03 Isolation

The system SHALL enforce garden access independently of server privileges.

#### Scenario: ID03.1 Isolation

- **WHEN** another account including a server administrator requests a private plant by ID
- **THEN** API and Wiki return no plant data and list totals exclude it.

### Requirement: ID04 Administration

The system SHALL let the first operator-created account configure registration and block users.

#### Scenario: ID04.1 Administration

- **WHEN** an administrator blocks a signed-in user
- **THEN** existing sessions stop working and new login fails without deleting data.

### Requirement: ID05 Database isolation

The system SHALL enforce private garden membership in both application authorization and PostgreSQL row policies.

#### Scenario: ID05.1 Reused connection

- **WHEN** a connection used by a garden owner is reused by a nonmember or without actor context
- **THEN** runtime queries cannot read or change that garden's private rows

### Requirement: ID06 Reliable background work

The system SHALL persist job intent atomically with the originating change and tolerate retries.

#### Scenario: ID06.1 Rollback

- **WHEN** an export request transaction rolls back
- **THEN** no job becomes eligible for that request

#### Scenario: ID06.2 Worker restart

- **WHEN** a worker restarts after recording an export result but before acknowledging the job
- **THEN** retrying the same request exposes only one export to the authorized requester

#### Scenario: ID06.3 Replaceable queue

- **WHEN** the same export is dispatched through pg-boss and a test adapter in separate contract runs
- **THEN** both receive the same job ID, kind, resource reference and earliest execution time without changing the relay or export handler

#### Scenario: ID06.4 Queue unavailable

- **WHEN** enqueue fails before durable acknowledgement
- **THEN** the committed outbox entry remains pending and retry uses the original job ID

### Requirement: ID07 Admission

The system SHALL enforce the selected registration policy and issue one private garden per new account.

#### Scenario: ID07.1 Mode matrix

- **WHEN** registration is attempted under each policy
- **THEN** admin-only permits operator creation, invitation mode requires a valid personal link, open signup admits eligible users and approval mode keeps applicants pending until approval.

#### Scenario: ID07.2 Application review

- **WHEN** an administrator rejects a rate-limited application with an optional reason
- **THEN** the applicant receives a decision without gaining a session or garden.

#### Scenario: ID07.3 Invitation boundaries

- **WHEN** a revoked, expired or email-mismatched invitation is redeemed
- **THEN** registration fails and no garden invitation overrides server policy.

### Requirement: ID08 Login

The system SHALL support local credentials and optional trusted OIDC.

#### Scenario: ID08.1 Local login

- **WHEN** SMTP and OIDC are disabled
- **THEN** users can sign in by unique username without email and users with verified email can also use that address.

#### Scenario: ID08.2 Federation

- **WHEN** an unknown issuer and subject pair presents an existing email
- **THEN** no account is linked solely by matching email and provisioning requires a trusted issuer, enabled provisioning and applicable group and admission rules.

#### Scenario: ID08.3 Fallback

- **WHEN** an administrator disables local login
- **THEN** the change requires a tested recovery path and provider failure leaves operator CLI access available.

### Requirement: ID09 Sessions and factors

The system SHALL make TOTP optional for every role and allow users to manage PostgreSQL sessions.

#### Scenario: ID09.1 Second factor

- **WHEN** an enrolled user signs in with a recovery code then repeats it
- **THEN** only the first attempt succeeds and regenerating the ten hashed single-use codes invalidates all previous codes.

#### Scenario: ID09.2 Device control

- **WHEN** a user inspects device, OS, browser, login time and last activity and revokes one session
- **THEN** that session fails on its next request, other sessions remain active until revoked together or expired.

#### Scenario: ID09.3 Policy

- **WHEN** a client exceeds configured login limits or attempts a sensitive change with stale authentication
- **THEN** temporary throttling or renewed identity confirmation applies respectively.

### Requirement: ID10 Recovery

The system SHALL support verified email, administrator-issued links and audited operator recovery.

#### Scenario: ID10.1 Reset

- **WHEN** a local user redeems an administrator link or a verified-email link within 30 minutes
- **THEN** the user sets the password privately, all sessions expire, replay fails and enabled TOTP remains active.

#### Scenario: ID10.2 Unavailable services

- **WHEN** an OIDC-only user requests a password reset during provider downtime
- **THEN** the normal flow refers to the provider and only an explicit audited CLI recovery can restore emergency administrative access.

#### Scenario: ID10.3 Invalid link

- **WHEN** a link expires or the address is unverified
- **THEN** no expired reset succeeds and no recovery email goes to the unverified address.

### Requirement: ID11 Profile privacy

The system SHALL keep profiles private by default and synchronize user preferences.

#### Scenario: ID11.1 Visibility

- **WHEN** another user searches for a hidden account or previews a visible profile
- **THEN** search and field visibility settings apply and email stays private.

#### Scenario: ID11.2 Travel

- **WHEN** a user changes time zone, language, theme, week start and date and time formats on one device
- **THEN** another device reflects the settings and garden deadlines retain their garden-local dates.

### Requirement: ID12 Operator controls

The system SHALL protect the last active administrator and audit privileged operations.

#### Scenario: ID12.1 Continuity

- **WHEN** concurrent role changes would disable the last active administrator
- **THEN** at least one active administrator remains and changes are attributable.

#### Scenario: ID12.2 Diagnostics

- **WHEN** an administrator tests SMTP and inspects instance health and audit history
- **THEN** results show service status without passwords, session cookies, integration keys or private collection contents.

### Requirement: ID13 Data lifecycle

The system SHALL support versioned private export, reversible deactivation and delayed erasure.

#### Scenario: ID13.1 Export

- **WHEN** a user downloads their archive
- **THEN** versioned JSON and CSV cover profile, preferences, owned gardens, plants and personal care records with no credentials or other users’ private data.

#### Scenario: ID13.2 Deactivation

- **WHEN** a user freezes the account
- **THEN** sessions end, the profile disappears and reactivation restores retained data.

#### Scenario: ID13.3 Cancellation

- **WHEN** the user cancels a confirmed deletion before day 30
- **THEN** the scheduled worker rechecks status and preserves the account.

#### Scenario: ID13.4 Restore

- **WHEN** a completed deletion is followed by restoration of an older backup
- **THEN** the deletion ledger is reapplied before access resumes and deleted private data stays unavailable.

### Requirement: QA11 Release acceptance

The system SHALL meet all six gates in docs/S11-ACCEPTANCE.md.

#### Scenario: QA11.1 A Functional

- **WHEN** the registration and login matrix runs
- **THEN** unit, PostgreSQL integration, OpenAPI and browser results cover every supported mode.

#### Scenario: QA11.2 B Security

- **WHEN** cross-account and recovery scenarios run
- **THEN** API, database, session and redaction checks pass with evidence.

#### Scenario: QA11.3 C Performance

- **WHEN** the reference workload completes
- **THEN** each measured p95 meets its documented target and failures are reported separately.

#### Scenario: QA11.4 D Accessibility

- **WHEN** the browser and manual accessibility matrix completes
- **THEN** both locales and themes meet WCAG 2.2 AA across the specified widths and engines.

#### Scenario: QA11.5 E Operations

- **WHEN** an operator starts, restarts and restores a clean Compose deployment
- **THEN** local access and isolation survive without SMTP or OIDC and queued work recovers safely.

#### Scenario: QA11.6 F Delivery

- **WHEN** the release candidate is submitted for acceptance
- **THEN** required GitHub Actions checks pass and scenario evidence is complete before explicit acceptance and archival.

### Requirement: ID14 Local credential protection

The system SHALL keep session credentials private and require fresh proof of identity for changes to optional TOTP.

#### Scenario: ID14.1 Enrollment

- **WHEN** a user starts enrollment and supplies a current password and a valid code within ten minutes
- **THEN** the server activates the encrypted secret, revokes other sessions and returns ten new recovery codes once

#### Scenario: ID14.2 Replay and ownership

- **WHEN** a previously accepted time step or recovery code is submitted again, including concurrently
- **THEN** at most one session is issued and session management never exposes another account's sessions

#### Scenario: ID14.3 Expiry and revocation

- **WHEN** a user signs in normally or selects remember me and later signs out everywhere
- **THEN** expiry is initially 24 hours or 30 days respectively and all of that user's sessions become invalid immediately after revocation

### Requirement: ID15 Server settings and capacity

An active administrator with recent authentication SHALL configure the instance name, default garden zone and optional account limit. Existing gardens keep their zones. All accounts, including blocked and pending accounts, count toward capacity. Administrators can clear the limit. Changes are audited.

#### Scenario: ID15.1 Last slot

- **WHEN** two valid registrations compete for one remaining slot
- **THEN** exactly one succeeds, the other has no account or garden, and a failed attempt preserves its invitation

#### Scenario: ID15.2 Instance settings

- **WHEN** an administrator changes the defaults
- **THEN** new gardens inherit the saved zone, existing gardens keep their local dates and a limit below the current population is refused
