## 1. Delivery

- [ ] 1.1 Map K01, K02, K03, K04 to executable checks. Reproduce the missing behavior before implementation.
- [ ] 1.2 Extend the detail DTO and SQL schema with optional update semantics and a default empty care note. Confirm that list responses omit notes.
- [ ] 1.3 Build the protected index, entry and edit routes with request-scoped fetching, localized errors and real links. Wire them into dashboard navigation.
- [ ] 1.4 Share form validation and version checks, handle cancellation and conflicts, invalidate affected Query data and refresh server views after save.
- [ ] 1.5 Test HTML with scripts disabled, hydrated saves, malicious markup, expired sessions and guest requests after authorized ones for HTML and RSC.

## 2. Acceptance

- [ ] 2.1 Inspect all three initial HTML responses in both locales, then edit, reload, verify dashboard agreement and test cross-session isolation.
- [ ] 2.2 Run the applicable AGENTS.md checks and record commands, results and scenario IDs in docs/progress.md.
