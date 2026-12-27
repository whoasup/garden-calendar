# Quick watering and history

## Why

Owners need to log watering once, review dates and undo a mistake while preserving a meaningful schedule.

## What Changes

- W01 One-tap watering
- W02 History
- W03 Corrections

## Capabilities

### New Capabilities

- `watering-log`: Owners need to log watering once, review dates and undo a mistake while preserving a meaningful schedule.

### Modified Capabilities

None.

## Impact

Lock the parent plant for each journal mutation. Validate the displayed Moscow day on quick writes. Repeated submissions for the latest day return an existing result.

Prerequisite — s05-plant-collection. Acceptance — Verify concurrent taps, sole-date correction, both undo paths and reload consistency.
