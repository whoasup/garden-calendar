# Acceptance matrix

These are expected outcomes. Record actual results in progress.md.

| Change | ID | Case | When | Then |
|---|---|---|---|---|
| s01-foundation | F01.1 | Empty database | a developer follows the README with test configuration | web loads and both API health endpoints return 200 |
| s01-foundation | F01.2 | Restart | the stack restarts with existing volumes | migrations do not repeat applied changes and data survives |
| s01-foundation | F02.1 | Connection lost | PostgreSQL stops after startup | live returns 200 and ready returns 503 within three seconds |
| s01-foundation | F02.2 | Recovery | connectivity returns | readiness returns 200 without rebuilding |
| s01-foundation | F02.3 | Invalid configuration | database credentials are absent or the time zone is invalid | startup fails with the field name and no secret value |
| s02-localized-public-site | I01.1 | First visit | a visitor opens / without a preference using ru-RU | the response redirects to /ru |
| s02-localized-public-site | I01.2 | Preference | a visitor previously selected English and returns to / with Russian browser settings | the response redirects to /en |
| s02-localized-public-site | I01.3 | Direct link | a visitor with English preferences opens /ru/login | the initial document language and page content are Russian |
| s02-localized-public-site | I01.4 | Fallback | the browser requests only unsupported languages at / | the destination is /en |
| s02-localized-public-site | I01.5 | Unknown prefix | someone requests /fr/wiki | the site returns 404 without a redirect loop or private lookup |
| s02-localized-public-site | I02.1 | Preserved location | the owner switches languages on a filtered list or a Wiki entry | the destination retains the route, ID and allowed query state and changes the locale |
| s02-localized-public-site | I02.2 | Unsaved form | a dirty editor would be replaced by a language change | the owner can cancel without losing input or confirm discard before switching |
| s02-localized-public-site | I02.3 | Catalog drift | one language lacks an active key or a mandatory plural branch | CI rejects the affected catalog |
| s02-localized-public-site | I02.4 | Moscow dates | a language switch occurs after Moscow midnight | both languages show the same calendar date, deadline and status with localized wording |
| s02-localized-public-site | L01.1 | Anonymous visit | a guest opens either localized home page with JavaScript disabled | the HTML explains the collection, reminders, quick watering, history and Wiki and links to localized sign-in |
| s02-localized-public-site | L01.2 | Public boundaries | public HTML, metadata, serialized state and sitemap are inspected | only public examples and public URLs are present, with no personal records or session data |
| s02-localized-public-site | L01.3 | Discovery | the localized landing page is requested | its title, description, canonical URL, alternate language links and document language match the published route |
| s03-owner-session | A01.1 | Initial setup | the same owner is provisioned twice and services restart | one account exists and its original password works |
| s03-owner-session | A01.2 | Another login | an operator tries to create a different owner | the CLI reports a conflict and keeps the first account |
| s03-owner-session | A01.3 | Rotation | the password is rotated through the CLI | the previous password and every prior session stop working |
| s03-owner-session | A02.1 | Valid credentials | two browsers sign in and refresh | both remain authorized and no session secret appears in JSON or JS storage |
| s03-owner-session | A02.2 | Invalid credentials | either the login or password is incorrect | both cases produce the same 401 and localized feedback with an empty password field |
| s03-owner-session | A02.3 | Throttling | an IP has five failed attempts in 15 minutes and tries again inside the window | the API returns 429 and Retry-After |
| s03-owner-session | A03.1 | Guest request | a protected request has no valid session | the API returns 401 without private content and private page navigation leads to localized login |
| s03-owner-session | A03.2 | Foreign origin | a write has a foreign Origin or lacks X-Plant-Request | 403 is returned without a write |
| s03-owner-session | A03.3 | Expiration | 30 days have elapsed since issue | the next request clears private state and requires login |
| s03-owner-session | A03.4 | Logout | the owner signs out on the phone and presses Back | private data remains hidden and the old phone session fails while the desktop session works |
| s03-owner-session | A04.1 | Ordinary login | a guest signs in from /ru/login without a target | the destination is /ru/dashboard |
| s03-owner-session | A04.2 | Private destination | a guest follows a protected localized link and completes login | the same allowed destination opens in the selected language |
| s03-owner-session | A04.3 | Unsafe target | returnTo points outside the app, to login, to the API or to a malformed path | the localized dashboard opens without an external redirect |
| s03-owner-session | A04.4 | Signed-in visit | the owner opens a localized home or login page | the destination is the dashboard in that language |
| s04-species-catalog | C01.1 | Initial load | migration and repeated seed run against an empty database | sixteen unique species exist and the collection is empty |
| s04-species-catalog | C01.2 | Species search | a user searches for the Russian term for ficus in either locale or types elastica | the first query matches three species and the second returns the rubber plant |
| s04-species-catalog | C01.3 | Literal search | a query contains a percent sign or underscore | the character does not act as a wildcard |
| s04-species-catalog | C01.4 | Bilingual lookup | a Russian interface user searches for Rubber plant | the result includes the Russian common name and matching Latin name |
| s04-species-catalog | C02.1 | From catalog | the owner selects a species | the draft contains an editable localized name and icon plus the stable species key |
| s04-species-catalog | C02.2 | No match | the owner chooses manual entry after an unmatched search | the draft keeps the typed name without species linkage |
| s04-species-catalog | C02.3 | Directory outage | loading fails | retry and manual entry remain available and existing input survives |
| s05-plant-collection | P01.1 | Same species | two plants share a name and have distinct periods | two IDs and separate one-event histories exist |
| s05-plant-collection | P01.2 | Manual creation | a manual plant with a one-day period and today's date is saved | it survives refresh and is due tomorrow |
| s05-plant-collection | P01.3 | Mandatory date | the date is absent, impossible or later than today in Moscow | the form flags the field and direct API calls return 400 without creating a plant |
| s05-plant-collection | P01.4 | Event failure | the first event insert fails | neither record remains |
| s05-plant-collection | P02.1 | Boundaries | the name is 80 characters, the description 2000 and the interval 365 | all values are accepted |
| s05-plant-collection | P02.2 | Invalid values | a blank name, 81-character name, 2001-character description, unknown icon, 0, 366 or 1.5 days is submitted individually | each invalid submission produces 400 and a field error |
| s05-plant-collection | P02.3 | Plain text | the description contains markup | it renders literally without executing |
| s05-plant-collection | P02.4 | Language change | the owner changes interface language | entered names and descriptions are unchanged |
| s05-plant-collection | P03.1 | Search | a plant named Window Ficus exists and the query is a padded uppercase substring of its name | the plant matches and clearing restores the full list |
| s05-plant-collection | P03.2 | Interval change | the period changes from seven to five days after a March 10 watering | the due date becomes March 15 without a new event |
| s05-plant-collection | P03.3 | Conflict | a second device changed the plant first | the API returns 409 and the draft remains available for comparison |
| s05-plant-collection | P04.1 | Cancel | the confirmation dialog is dismissed | the plant and history remain intact |
| s05-plant-collection | P04.2 | Confirm | one of two same-name plants is deleted | only that plant and its events disappear and its authenticated detail request returns 404 |
| s06-watering-log | W01.1 | Ordinary watering | the latest watering was March 10, interval seven, and the owner taps Water on March 19 | one event is added, the next due date is March 26 and Watered today is disabled |
| s06-watering-log | W01.2 | Two devices | two clients record today concurrently | one event is created and the version increments once |
| s06-watering-log | W01.3 | Midnight | a quick request carries yesterday's date | the API returns 409 DAY_CHANGED without inserting and the client refreshes the day |
| s06-watering-log | W01.4 | Lost reply | the write succeeds but the response is lost | rereading shows exactly one event |
| s06-watering-log | W02.1 | Past day | the last watering was May 5, today is May 10 and May 8 is recorded | history shows May 8 then May 5 and the due date follows May 8 |
| s06-watering-log | W02.2 | Invalid day | a new event predates the latest one or lies in the future | the request fails without an insert and explains the issue |
| s06-watering-log | W02.3 | Repeat | the latest day is submitted again | event count and version are unchanged |
| s06-watering-log | W03.1 | Undo | March 19 is undone after the previous watering on March 10 | March 10 and its deadline are restored |
| s06-watering-log | W03.2 | Only event | the sole event has an incorrect date | deletion returns 409 LAST_REQUIRED and a valid correction succeeds |
| s06-watering-log | W03.3 | Stale undo | a newer event was recorded on another device | canceling the old event returns 409 without changing the latest one |
| s06-watering-log | W03.4 | Invalid order | the latest date would move onto or before its predecessor | the operation fails and both dates survive |
| s07-responsive-dashboard | D01.1 | Today | the latest event is March 10, interval seven and today March 17 | a due-today label, icon and March 17 deadline appear |
| s07-responsive-dashboard | D01.2 | Overdue | Moscow enters March 18 while the page is open online | the visible page shows one day overdue within a minute |
| s07-responsive-dashboard | D01.3 | Upcoming | two days remain | the card shows a date and a localized two-day label |
| s07-responsive-dashboard | D01.4 | Travel | two devices in Hanoi and Moscow observe March 17 at 22:00 UTC | both calculate March 18 and the same status |
| s07-responsive-dashboard | D02.1 | Stable order | several plants share a date | case-insensitive name and then ID break ties |
| s07-responsive-dashboard | D02.2 | Combined filters | three names match and one is overdue under the overdue filter | one card is visible and the totals show three matches with one overdue |
| s07-responsive-dashboard | D02.3 | After watering | the final due-today card is watered | counts update and an empty state and undo remain available |
| s07-responsive-dashboard | D03.1 | Small phone | a 320-pixel screen shows an unbroken 80-character name | text wraps and the action remains visible without horizontal page scrolling |
| s07-responsive-dashboard | D03.2 | Wide desktop | the viewport is 1920 pixels wide | a bounded card grid displays direct actions |
| s07-responsive-dashboard | D03.3 | Keyboard | the user opens and closes a form by keyboard | focus is visible, trapped while open and restored on close |
| s07-responsive-dashboard | D03.4 | Without color | colors cannot be distinguished | icons and text convey status and each quick action identifies its plant |
| s07-responsive-dashboard | D04.1 | First login | the collection is empty without filters | the owner can add a first plant |
| s07-responsive-dashboard | D04.2 | No results | search finds no match | clear and create-from-query actions are available |
| s07-responsive-dashboard | D04.3 | Offline | a list request fails | retry appears and cached results are marked stale without false success |
| s08-plant-wiki | K01.1 | Initial visit | the owner has two plants of one species and one manual plant | the index shows three links with distinct IDs and no unadded species |
| s08-plant-wiki | K01.2 | Search | a saved name substring is submitted in the Wiki | the HTML includes the matching plants and the query survives a language switch |
| s08-plant-wiki | K01.3 | Empty collection | the owner has no plants | a localized empty view offers a link to the dashboard add flow |
| s08-plant-wiki | K01.4 | Navigation | the owner follows a card link or an index result | the entry opens at the same stable plant ID |
| s08-plant-wiki | K02.1 | Index HTML | a signed-in browser requests the Wiki without executing scripts | matching names and working detail links are visible in the HTML document |
| s08-plant-wiki | K02.2 | Detail HTML | an authorized direct request reads an entry before hydration | the HTML contains the saved name, description, notes, period, last and next watering dates and an edit link |
| s08-plant-wiki | K02.3 | Edit HTML | a signed-in owner opens the edit URL before hydration | the input values and plain text notes are present in accessible controls and submission is disabled until ready |
| s08-plant-wiki | K02.4 | Missing plant | a signed-in visitor opens a deleted or malformed plant ID | a localized 404 page offers return navigation and no previous plant data |
| s08-plant-wiki | K02.5 | Unavailable API | the internal request for a private entry fails | a localized retry view appears without cached private data or a misleading empty collection |
| s08-plant-wiki | K03.1 | Shared fields | an owner edits name, description, icon and interval and saves | the same ID displays updated fields on the detail page, index and dashboard and the next deadline reflects the new period |
| s08-plant-wiki | K03.2 | Private notes | the owner saves up to 10000 characters with markup and line breaks | notes render as escaped text with line breaks on the entry, survive a language switch and are absent from list payloads |
| s08-plant-wiki | K03.3 | Validation | a note exceeds 10000 characters | both clients and API reject the input without losing the local draft |
| s08-plant-wiki | K03.4 | Conflict | a watering changes the version while the editor is open | saving returns 409 and the owner can compare their draft with fresh data before an explicit retry |
| s08-plant-wiki | K03.5 | Cancel | an owner cancels an edited form and confirms discard | the detail view opens with unchanged data |
| s08-plant-wiki | K03.6 | Other edits | a dashboard edit omits careNotes | the original notes remain intact |
| s08-plant-wiki | K04.1 | Guest deep link | a signed-out visitor requests an index, detail or edit URL | login opens in the correct language and the response includes no plant content |
| s08-plant-wiki | K04.2 | Cache isolation | an authenticated request is followed by a guest request for the same HTML or RSC resource | private responses prohibit storage and the second response reveals no owner content |
| s08-plant-wiki | K04.3 | Deleted entry | a plant is deleted from the dashboard | its article disappears from the index and an authenticated direct visit returns 404 |
| s08-plant-wiki | K04.4 | Session expires | the session expires during editing | the save fails with 401, the in-memory draft is cleared and login opens without placing form content in the URL |
| s09-release-checks | Q01.1 | Two devices | the owner creates and waters on a phone and focuses the desktop | the desktop shows one matching event and fresh details |
| s09-release-checks | Q01.2 | Clean installation | CI starts from an empty database | migration, guest landing, login, creation, search, watering, undo, Wiki edit, deletion and logout succeed in order |
| s09-release-checks | Q02.1 | Contract break | an API response includes a timestamp in place of a calendar date | contract tests block release |
| s09-release-checks | Q02.2 | Latency | 100 warmed list requests run with 500 plants and 10000 events | the 95th percentile stays at or below 500 milliseconds |
| s09-release-checks | Q02.3 | Accessibility | landing, login, dashboard, Wiki and forms are exercised in both languages | no serious or critical automated violations remain and manual keyboard navigation succeeds |
| s09-release-checks | Q02.4 | Language coverage | the full route matrix runs for en and ru | no missing messages, raw keys, hydration warnings or wrong-locale server content are observed |
| s09-release-checks | Q02.5 | Privacy regression | a guest receives any owner fixture marker in public or protected responses | release is blocked |
| s10-self-host | R01.1 | Clean server | an operator follows the runbook on a clean host | the public page, login, empty dashboard, directory and private Wiki work in both languages |
| s10-self-host | R01.2 | Network boundary | published application ports are inspected | only 80 and 443 are public, HTTP redirects to HTTPS and database and app ports are private |
| s10-self-host | R01.3 | Restart | containers are recreated with volumes retained | owner, languages, plants, Wiki notes and history survive |
| s10-self-host | R01.4 | SSR path | the deployed Wiki receives a direct HTTPS request | the internal API authenticates it and no internal URL or token appears in the document |
| s10-self-host | R02.1 | Restore | a snapshot is loaded into a fresh database and sessions are revoked | after login, plant count, notes, watering dates, descriptions and intervals match |
| s10-self-host | R02.2 | Failed migration | an upgrade migration fails on staging | incompatible services receive no traffic and the previous release is restored successfully |
| s02-localized-public-site | T01.1 | Initial appearance | a guest visits without a saved preference | Latte is used in light mode and Mocha in dark mode without a flash of the other palette |
| s02-localized-public-site | T01.2 | Remembered selection | the user selects Mocha or Latte and switches locale, reloads or signs out | the selected palette survives all transitions and the accessible control offers the other theme |
| s02-localized-public-site | T01.3 | Private content | the owner edits a plant or opens the watering history | controls, popovers, overlays and status indicators inherit the theme and remain usable with a keyboard |
