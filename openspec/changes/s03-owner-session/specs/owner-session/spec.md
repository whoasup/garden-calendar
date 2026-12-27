# Login and owner sessions

## Purpose

One pre-provisioned owner can sign in on several devices while visitors cannot read any private content.

## ADDED Requirements

### Requirement: A01 Provisioning

The system SHALL allow one owner without public registration.

#### Scenario: A01.1 Initial setup

- **WHEN** the same owner is provisioned twice and services restart
- **THEN** one account exists and its original password works

#### Scenario: A01.2 Another login

- **WHEN** an operator tries to create a different owner
- **THEN** the CLI reports a conflict and keeps the first account

#### Scenario: A01.3 Rotation

- **WHEN** the password is rotated through the CLI
- **THEN** the previous password and every prior session stop working

### Requirement: A02 Login

The system SHALL issue independent sessions after successful credential checks.

#### Scenario: A02.1 Valid credentials

- **WHEN** two browsers sign in and refresh
- **THEN** both remain authorized and no session secret appears in JSON or JS storage

#### Scenario: A02.2 Invalid credentials

- **WHEN** either the login or password is incorrect
- **THEN** both cases produce the same 401 and localized feedback with an empty password field

#### Scenario: A02.3 Throttling

- **WHEN** an IP has five failed attempts in 15 minutes and tries again inside the window
- **THEN** the API returns 429 and Retry-After

### Requirement: A03 Access control

The system SHALL check each protected request and reject forged writes.

#### Scenario: A03.1 Guest request

- **WHEN** a protected request has no valid session
- **THEN** the API returns 401 without private content and private page navigation leads to localized login

#### Scenario: A03.2 Foreign origin

- **WHEN** a write has a foreign Origin or lacks X-Plant-Request
- **THEN** 403 is returned without a write

#### Scenario: A03.3 Expiration

- **WHEN** 30 days have elapsed since issue
- **THEN** the next request clears private state and requires login

#### Scenario: A03.4 Logout

- **WHEN** the owner signs out on the phone and presses Back
- **THEN** private data remains hidden and the old phone session fails while the desktop session works

### Requirement: A04 Navigation after login

The system SHALL return owners to safe localized routes.

#### Scenario: A04.1 Ordinary login

- **WHEN** a guest signs in from /ru/login without a target
- **THEN** the destination is /ru/dashboard

#### Scenario: A04.2 Private destination

- **WHEN** a guest follows a protected localized link and completes login
- **THEN** the same allowed destination opens in the selected language

#### Scenario: A04.3 Unsafe target

- **WHEN** returnTo points outside the app, to login, to the API or to a malformed path
- **THEN** the localized dashboard opens without an external redirect

#### Scenario: A04.4 Signed-in visit

- **WHEN** the owner opens a localized home or login page
- **THEN** the destination is the dashboard in that language
