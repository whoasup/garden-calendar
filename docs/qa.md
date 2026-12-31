# Verification strategy

The acceptance matrix records expected outcomes. Results belong in progress.md. Every original scenario ID and each new route and locale scenario must trace to a test or an explicit manual protocol.

| Level | Tools | Coverage |
|---|---|---|
| Unit | Vitest with injectable Clock | Dates, Moscow transitions, validators, language selection, plural branches and safe redirects |
| Component | Playwright locators and route interception | Slow search, pending states, forms, language changes, stale drafts, filter counts and accessibility |
| Integration | Supertest and real PostgreSQL | OpenAPI, cookies, Origin, permissions, SQL, rollback, concurrency, private notes |
| SSR | Direct HTTP and Playwright with scripts disabled | Visible HTML text and fields, redirect status, 404, no-store, authenticated versus guest payloads |
| End to end | Chromium and WebKit | Full journeys, two browser contexts, mobile layout, hydration and localization |
| Operations | Docker Compose in staging | TLS, images, private network, migration failure, restart, restore and rollback |

## Reference journey

1. Start from an empty isolated database. Migrate and seed twice. Create one owner. Inspect the public page and localized login before authorizing two browsers. Verify no personal content appears in guest responses.
2. Fix API time at noon in Moscow on March 18, 2026. Create Window ficus from the catalog, last watered March 10 with a seven-day interval. It is overdue by one day.
3. Add Begonia manually with March 15 and three days, then Ficus with March 17 and four days. Counts in all, overdue, today and upcoming order are 3, 1, 1, 1. Search FICUS to get 2, 1, 0, 1.
4. Reset search and select overdue. Water the only match. Check the March 25 deadline, counts of 3, 0, 1, 2 and undo from the empty view. Undo restores one event and the prior deadline.
5. Record today simultaneously in both browsers. Assert a single event, a single version increase and consistent views. Attempt a stale update. Simulate a lost reply and refresh.
6. Advance from March 18 at 20:59:59 UTC to 21:00:00 UTC. Moscow enters March 19 and Begonia becomes overdue. A stale quick request fails. Repeat with device time zones Asia/Ho_Chi_Minh and America/New_York. Run all ten calendar-cases.json fixtures.
7. Open the private index, article and editor in en and ru using direct requests. Assert actual visible elements before scripts run. Verify hydrated editing, English-to-Russian navigation and preservation of user content. Update the interval, icon and notes. Check both surfaces and reload.
8. Open the same entry in two contexts. Record a watering on one and try to save the stale draft on the other. Resolve explicitly. Delete a plant, check its authenticated 404 and sign out. Verify Back, a fresh guest, a second session and expiry.

## Failure cases and release gates

- Run every route in routes.md in both languages, logged in and logged out. Include direct requests, RSC navigation, refresh, unsupported locales, safe return targets, expired sessions, backend outage and malicious returnTo inputs. Inspect actual HTML excluding embedded scripts. Use a unique private fixture marker to detect leaks. Ensure no cross-request Query cache or session reuse.
- Check locale parity, message interpolation, English and Russian plural forms, date formatting, keyboard announcements and localized validation. Fail on missing keys, raw keys, hydration mismatch or untranslated template text. Owner content and scientific names are exempt from translation.
- Exercise invalid UUIDs, duplicate scalar query fields, empty or future dates, impossible leap dates, fractional periods, 0 and 366, unknown icons and species, script-like text, multiline notes, Unicode names and literal percent, underscore and apostrophe searches.
- Exercise 401, 403, 404, 409, 429, 500 and 503, missing versions, incorrect Origin, simultaneous writes, a mismatched plant and event, outage around midnight and rollback of a failed first event.
- Test 320×568, 360×800, 390×844, 768×1024, 1024×768, 1440×900 and 1920×1080 plus 639/640, 959/960 and 1279/1280 boundaries. Verify 200% zoom, no horizontal overflow, long words, keyboard overlays and keyboard-only use. Run axe and document manual assistive checks. Distinguish emulated screens from physical Android and iOS devices.
- Run a production build on a stated 2 vCPU, 4 GB reference host with 500 plants and 20 events each. Warm each loopback API workload with ten reads. Measure 100 sequential authenticated requests each for the full list and a name query. Require the 95th sorted elapsed time to be at most 500 ms for each workload with zero errors.
- Never expose a test clock endpoint or run destructive test fixtures in production. Record the exact commit, applicable scenario IDs, commands, exit results and redacted evidence. Mark missing checks BLOCKED and distinguish them from failures.
