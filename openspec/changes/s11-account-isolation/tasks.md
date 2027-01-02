## 1. Contracts and baseline

- [ ] 1.1 Reconcile earlier single-owner deltas. Update routes, data model, shared Zod contracts, OpenAPI 3.1, bilingual messages and operator guidance before behavior changes.
- [ ] 1.2 Map each scenario below to named test cases in docs/progress.md. Start every behavior with a failing check, record the failure, implement and rerun it before marking completion.

## 2. Isolation before account admission

- [x] 2.1 ID05.1 Test Drizzle rollback, locks and pool reuse with runtime roles. Implement PostgreSQL 17 migrations, membership policies and transaction-scoped identity.
- [x] 2.2 ID01.1, ID01.2 Implement clean Compose setup, server defaults, token consumption and concurrent bootstrap protection.
- [x] 2.3 ID03.1 Verify API and SSR isolation with two accounts and a nonmember administrator across reads, writes, search, totals and Wiki.
- [ ] 2.4 ID06.1, ID06.2, ID06.3, ID06.4 Implement JobQueue contracts, test adapter, pg-boss schema permissions, outbox relay and retry limits. Test worker restart and adapter-only imports.

## 3. Account access

- [ ] 3.1 ID02.1, ID07.1, ID07.2, ID07.3 Implement the four modes, invitation races, approvals, rejection, caps and private garden creation.
- [ ] 3.2 ID08.1, ID08.2, ID08.3 Test local credentials and a controlled OIDC provider, group admission, explicit linking and operator fallback.
- [ ] 3.3 ID09.1, ID09.2, ID09.3 Implement TOTP, code rotation, session controls, throttling and recent confirmation. Verify server cookie attributes.
- [ ] 3.4 ID10.1, ID10.2, ID10.3 Exercise SMTP, administrator links and CLI recovery with controlled clocks and revoked sessions.

## 4. User and operator surfaces

- [ ] 4.1 ID11.1, ID11.2 Build privacy controls and device-synced settings. Exercise different garden and user time zones across midnight.
- [ ] 4.2 ID04.1, ID12.1, ID12.2 Build administration, instance settings, audit, diagnostics and alerts. Test last-admin races and secret redaction.
- [ ] 4.3 ID13.1, ID13.2 Implement versioned export, private downloads, freeze and reactivation. Test account switching.
- [ ] 4.4 ID13.3, ID13.4 Test cancellation and expiry with a controlled clock. Implement cleanup and rehearse deletion replay after backup restore.

## 5. Release evidence

- [ ] 5.1 QA11.1 Run functional suites and compare REST responses, errors, filters and pagination with OpenAPI and Zod.
- [ ] 5.2 QA11.2 Record isolation, privacy, session, recovery, factor and log checks.
- [ ] 5.3 QA11.3 Run the reference workload and publish raw samples and separate p95 results.
- [ ] 5.4 QA11.4 Execute the browser matrix and manual WCAG 2.2 AA review.
- [ ] 5.5 QA11.5 Rehearse clean Compose installation, container restart, backup and isolated restoration without optional integrations.
- [ ] 5.6 QA11.6 Verify GitHub Actions and traceability against docs/S11-ACCEPTANCE.md. Obtain explicit epic acceptance before any separate archive task.

## 6. Security implementation checks

- [x] 6.1 ID09.1 ID14.1 ID14.2 Test enrollment, password checks, code rotation, consumption and concurrent reuse.
- [x] 6.2 ID09.2 ID14.3 Test session ownership, expiry, individual revocation and global logout.
- [x] 6.3 Verify localized sign-in and security settings in Chromium with disposable secrets.

## 7. Profile implementation checks

- [x] 7.1 ID11.1 Verify hidden defaults, same-server exact lookup, field projection, preview and withdrawal.
- [ ] 7.2 ID11.1 Complete private email, activity and invitation preferences alongside the dependent services.

## 8. Personal preference checks

- [x] 8.1 ID11.2 Verify six preferences in two independent browser sessions, account-scoped updates and garden-local dates across midnight.

## 9. Administration checks

- [x] 9.1 ID04.1 ID12.1 Verify account creation, user search, blocking, role races, recent sign-in and session invalidation.
- [x] 9.2 ID07.1 ID07.3 ID12.2 Verify admission mode changes, invitation revocation and redacted administrative history.

## 10. Server capacity

- [x] 10.1 ID15.1 ID15.2 Exercise last-slot concurrency, invitation rollback, access control and settings persistence.

## 11. Operational checks

- [x] 11.1 ID12.2 Test administrator-only metrics, storage scope, automatic refresh and redaction.
- [x] 11.2 ID12.2 Verify TLS SMTP connection checks without sending mail. Reject untrusted destinations in request bodies and redact provider errors.

## 12. Dispatch foundation
- [x] 12.1 ID06.1 ID06.4 Test rollback, concurrent dispatch, retry delay and stable identifiers on lost acknowledgement.
- [x] 12.2 ID06.3 Exercise the same reference-only dispatch contract with a test queue and pg-boss.

## 13. Personal export
- [x] 13.1 ID06.2 Restart a queue consumer after snapshot commit and before acknowledgement. Verify one unchanged result.
- [x] 13.2 ID13.1 Verify versioned JSON and CSV, private downloads, expiry, active account checks and the profile action.
