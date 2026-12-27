# Deployment and recovery

## Why

An operator can deploy the web server and API on one domain, upgrade them and restore the private collection.

## What Changes

- R01 Deployment
- R02 Disaster recovery

## Capabilities

### New Capabilities

- `self-hosting`: An operator can deploy the web server and API on one domain, upgrade them and restore the private collection.

### Modified Capabilities

None.

## Impact

Build immutable web and API images, run Caddy and PostgreSQL, and run migrations as a separate job. Use a private web-to-API URL for SSR. Do not export the Next.js site as static files.

Prerequisite — s09-release-checks. Acceptance — Demonstrate installation, restart, backup, restoration and rollback on staging. Report live deployment separately.
