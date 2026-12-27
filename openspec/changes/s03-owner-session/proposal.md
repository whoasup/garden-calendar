# Login and owner sessions

## Why

One pre-provisioned owner can sign in on several devices while visitors cannot read any private content.

## What Changes

- A01 Provisioning
- A02 Login
- A03 Access control
- A04 Navigation after login

## Capabilities

### New Capabilities

- `owner-session`: One pre-provisioned owner can sign in on several devices while visitors cannot read any private content.

### Modified Capabilities

None.

## Impact

Provision one owner via a CLI with a non-echoing password prompt. Use an opaque host-only cookie and PostgreSQL session records. Keep the API protected by default.

Prerequisite — s02-localized-public-site. Acceptance — Verify login and logout in both languages, revocation, two devices and rejection of stale sessions.
