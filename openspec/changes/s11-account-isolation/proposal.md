# Private accounts

## Why

Allow independent users to join a server with separate private gardens.

## What Changes

- ID01 Fresh installation — initialize exactly one first administrator and private garden using a single-use setup token.
- ID02 Registration — support admin creation, invitation by default, approval and open signup.
- ID03 Isolation — enforce garden access independently of server privileges.
- ID04 Administration — let the first operator-created account configure registration and block users.
- ID05–ID06 Enforce database isolation and durable, replaceable job delivery.
- ID07–ID10 Cover admission policies, local and federated login, optional factors, sessions and recovery.
- ID11–ID13 Provide private profiles, operator controls and account lifecycle management.
- ID14 Require session-bound authenticator enrollment, one-time recovery codes and per-account device controls.
- QA11 Apply the [six acceptance gates](../../../docs/S11-ACCEPTANCE.md).

## Capabilities

### New Capabilities

- `account-isolation` — Allow independent users to join a server with separate private gardens.

### Modified Capabilities

None in the accepted baseline. Reconcile open deltas before implementation.

## Impact

Target a fresh Docker Compose installation only. Review NestJS authorization, PostgreSQL migrations, shared contracts, Next.js routes and operator documentation. See [delivery constraints](../../../docs/ROADMAP.md).

## Architecture scope

Adopt the [target architecture](design.md) incrementally. Verify Drizzle transactions, PostgreSQL row policies and pg-boss in Docker Compose before relying on them for private data and durable jobs.
Use an application-owned JobQueue interface with a pg-boss adapter. Defer Redis and BullMQ.
