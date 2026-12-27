## 1. Delivery

- [ ] 1.1 Map W01, W02, W03 to executable checks. Reproduce the missing behavior before implementation.
- [ ] 1.2 Write competing PostgreSQL request tests, day-boundary checks and last-event invariant tests.
- [ ] 1.3 Implement history GET, event POST, PATCH and DELETE with ownership, sequencing, version checks and updated response shapes.
- [ ] 1.4 Implement localized quick action, pending state, timed undo, history, correction, missed watering and confirmed removal.
- [ ] 1.5 Test lost responses, refresh and cache agreement. Verify filtered list membership through the API until s07.

## 2. Acceptance

- [ ] 2.1 Verify concurrent taps, sole-date correction, both undo paths and reload consistency.
- [ ] 2.2 Run the applicable AGENTS.md checks and record commands, results and scenario IDs in docs/progress.md.
