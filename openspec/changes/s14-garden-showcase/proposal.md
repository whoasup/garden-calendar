# Profiles, showcases and media

## Why

Let owners show selected plants to other accounts on the same server.

## What Changes

- MS01 Images — support cropped avatars, covers and plant photos with size limits, compression, thumbnails and metadata removal.
- MS02 Storage — allow administrators to migrate between local and S3-compatible storage in either direction.
- MS03 Visibility — offer opt-in profiles and owner-published garden and plant links for signed-in local users.
- MS04 Views — provide grid, list and compact collection layouts.

## Capabilities

### New Capabilities

- `garden-showcase` — Let owners show selected plants to other accounts on the same server.

### Modified Capabilities

None in the accepted baseline. Reconcile open deltas before implementation.

## Impact

Depends on s13. Review NestJS authorization, PostgreSQL migrations, shared contracts, Next.js routes and operator documentation. See [delivery constraints](../../../docs/ROADMAP.md).
