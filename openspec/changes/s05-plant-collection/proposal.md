# Plant collection and schedule

## Why

An owner can manage separate plants with required starting dates and find saved instances by name.

## What Changes

- P01 Creation
- P02 Input validation
- P03 Search and edit
- P04 Removal

## Capabilities

### New Capabilities

- `plant-collection`: An owner can manage separate plants with required starting dates and find saved instances by name.

### Modified Capabilities

None.

## Impact

Create the plant and its initial watering in one transaction. Read the latest event to derive the deadline. Store a DATE for each event and keep version checks on all changes.

Prerequisite — s04-species-catalog. Acceptance — Create plants both ways, reject an empty date, edit a period and delete one same-name plant safely.
