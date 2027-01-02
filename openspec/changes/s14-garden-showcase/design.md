# Profiles, showcases and media

## Context

Let owners show selected plants to other accounts on the same server.

## Decisions

Serve private objects through authorized reads. Publish a separate allowlist of display fields. Use stable media IDs, a local Docker volume by default and optional private S3 or MinIO. Copy and verify checksums before switching references. Retain source objects for rollback and restore metadata with blobs.

## Risks and rollback

Before rollout, exercise visibility with two accounts. Disable new entry points on failure. Preserve durable records and rehearse restoring a matched release and backup before schema changes. Never fall back to unscoped reads.
