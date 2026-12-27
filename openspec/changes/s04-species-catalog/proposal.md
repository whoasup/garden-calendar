# Bilingual species directory

## Why

Owners can find a species by its English, Russian or Latin name or start a personal plant manually.

## What Changes

- C01 Directory
- C02 Creation options

## Capabilities

### New Capabilities

- `species-catalog`: Owners can find a species by its English, Russian or Latin name or start a personal plant manually.

### Modified Capabilities

None.

## Impact

Seed sixteen species by stable key. Search both common names and the Latin name in PostgreSQL, independent of the interface locale.

Prerequisite — s03-owner-session. Acceptance — Seed twice, search in both languages and open a manual draft with the directory offline.
