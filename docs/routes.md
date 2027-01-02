# Routes, rendering and access

The base URL is a single HTTPS origin. Replace {locale} with en or ru and {id} with a plant UUID. Use one canonical URL without a trailing slash. Keep /api/v1 and static assets outside locale routing.

| Path | Signed out | Signed in | Initial response |
|---|---|---|---|
| / | Resolve locale, redirect to home | Resolve locale, redirect to dashboard | Temporary redirect, no shared caching |
| /{locale} | Public project overview | Redirect to dashboard | Server-rendered public content |
| /{locale}/login | Login form | Redirect to validated target or dashboard | Server HTML and hydrated form |
| /{locale}/dashboard | Login with safe return path | Card grid, filters and actions | Server session gate, client collection via TanStack Query |
| /{locale}/wiki | Login with safe return path | Searchable personal Wiki | Server-rendered index with real links |
| /{locale}/wiki/{id} | Login with safe return path | Complete entry | Server-rendered article |
| /{locale}/wiki/{id}/edit | Login with safe return path | Shared fields and notes | Server-rendered populated form, hydrated save |

## Navigation contract

- Use temporary redirects for session- or preference-dependent decisions. On a direct URL the explicit supported locale wins. Redirect known unprefixed application routes to their localized equivalents for legacy bookmarks. Do not interpret unknown first segments as a language. Unsupported language prefixes and unknown routes return 404. Preserve a supported prefix on the localized error screen.
- On protected deep links authenticate before a plant lookup, including malformed IDs. On success, use the requested route. On a missing session, send the guest to the matching login page with a validated returnTo. Use URLSearchParams. The target contains a locale-relative path such as /wiki/{id}/edit. Rebuild the final URL with the active language after login. A guest opening /ru/wiki/{id} who switches to English while signing in returns to /en/wiki/{id}.
- Allow only /dashboard, /wiki, /wiki/{UUID}, /wiki/{UUID}/edit. Reject absolute, protocol-relative, encoded separator, backslash, traversal, control-character, nested redirect, fragment and unrecognized targets. Parse once, validate route segments strictly and reconstruct internally. Fall back to /{locale}/dashboard. Never store a draft, session secret or credentials in a URL.
- For ordinary in-app navigation preserve q on Wiki and q, status and add=1 on dashboard where appropriate. Use the exact allowed status enum. Clear add on dismissal. Preserve only validated query state during language switching. Strip search text from login redirect URLs to avoid copying personal queries into login logs. Set Referrer-Policy: no-referrer on private routes and redact query strings in access logs.
- Successful logout clears local private state and returns to the localized public page. An expired session returns to localized login. Failed checks caused by an unavailable service display a retry view. Never render private content during a redirect, fallback or error.

## Server rendering contract

1. Use Next.js App Router with a locale segment. Perform access checks on every protected render using a server-only request-scoped data access function. A layout or routing redirect alone is insufficient. NestJS validates every private endpoint and object ownership as well.
2. Await the request cookie store, extract only the application session cookie and forward only that cookie to an allowlisted internal API base over the isolated network. Never forward arbitrary inbound headers. Do not send cookies to user-controlled hosts or follow upstream redirects. Set an explicit timeout, handle 401, 404 and service errors separately. No database credentials in web.
3. Use uncached per-request fetches for authentication and private reads. Keep QueryClient instances request-local during server rendering. No static generation, ISR or shared response cache for private routes. Ensure HTML, React Server Component payloads, private redirects and protected API responses use Cache-Control: private, no-store. Avoid public caching on session-dependent home and login responses as well.
4. Resolve authorization and entry existence before streaming the document shell so direct unauthenticated visits redirect and missing entries can return HTTP 404. Use Next.js notFound handling before streaming and verify the HTTP status in production. No private details in metadata, JSON-LD, shared layouts, error reports or public examples.
5. Index uses GET /plants?q=...&status=all. Sort its returned matches by localized name then ID for an alphabetical directory. Use a standard GET search form and anchors that work without scripts. Detail and edit use GET /plants/{id}. Render text as HTML elements and saved values in controls. A blank client shell, loading skeleton alone or content found only in a serialized script fails SSR acceptance.
6. Hydrate only interactive components. Keep save disabled until the form is ready and provide a localized no-script explanation. On successful PATCH update versioned client data, invalidate plant, list and history queries, and navigate to a fresh server-rendered detail route. Force fresh data on subsequent dashboard and Wiki visits, including Back navigation. Verify server reads after reload. A full navigation is an acceptable fallback if a router cache would preserve stale content.
7. Mark signed-in pages and login noindex. Expose only /en and /ru in the sitemap. Each landing page has localized metadata, a self-canonical HTTPS URL, reciprocal en and ru alternates and an x-default to /. The home page uses static sample data only. A guest needs no API credentials to understand the project.

## Route acceptance example

Open a Russian Wiki link as a guest. Verify the first protected response redirects without an article. Complete login in English. Inspect the English article and editor with JavaScript disabled. Re-enable JavaScript and change the period from seven to five. The entry and dashboard show the new deadline. Sign out and reload the same URL with a fresh guest context. Inspect HTML, RSC responses, cache headers and browser Back behavior.

## s11 account entry

The localized login page reads GET /api/v1/admission. Before initialization the operator submits POST /api/v1/setup with the CLI token. After initialization the page offers POST /api/v1/register according to policy. Account creation always requires a separate login. Account-specific responses use private no-store caching.

The private /{locale}/security page lists devices and manages TOTP. The signed-out redirect targets login with a validated return path. POST /api/v1/auth/login accepts optional remember and code fields. A correct password with an enrolled account and no code returns FACTOR_REQUIRED without creating a session.

Operator-issued recovery links use /{locale}/reset#TOKEN. The reset form clears the fragment on load and sends the token only in a POST body to /api/v1/auth/reset. Expired links fail without account disclosure. A successful password reset revokes sessions and preserves enrolled TOTP.

### Private profiles

The authenticated /{locale}/profile route reads GET /api/v1/profile without caching. PATCH /api/v1/profile replaces the current user's display name, bio, discovery flag and field visibility flags. The server derives account identity from the session. The preview shows unsaved choices, while lookup uses saved settings.

POST /api/v1/profile/search accepts an exact local login in a JSON body. Only active accounts that explicitly enable lookup are eligible. Missing, hidden and inactive accounts return the same 404. A match includes the login and only opted-in fields. Email, internal IDs, roles, gardens and activity are excluded. Joined dates use the UTC calendar date.

### Account preferences

Authenticated GET /api/v1/preferences returns only saved choices for the current account. PATCH merges supplied fields in PostgreSQL. No account ID is accepted. Locale, theme, time zone, first weekday, calendar format and hour cycle are edited on /{locale}/profile. The signed-in header also persists language and theme changes. With no saved settings the browser and route supply defaults.

The active tab checks for updates on focus, on becoming visible and every minute. Language navigation is suppressed during marked edits and factor setup. System theme follows the device. The first weekday is stored for calendar views. Native browser date pickers retain their own regional settings. Session timestamps are instants in the personal zone. Plant dates and garden midnight retain the garden zone.

### Server administration

An administrator opens /{locale}/admin from the private profile. Guests return through login. Authenticated members without an active administrator role receive a not-found page. GET /api/v1/admin/accounts requires an administrator and exposes login, role, state, mode, active invitation IDs and expirations and the last 20 administrative events. It excludes garden data, profile details, password hashes, session credentials and invitation secrets.

All admin writes recheck privileges and require a live session created within 15 minutes. POST /admin/accounts accepts approve, reject, block, unblock, terminate, grant and revoke under /api/v1. Blocking and role changes end affected sessions. A transaction serializes transitions on the instance row and refuses loss of the last active administrator. POST /admin/create creates an active account. POST /admin/policy updates the registration mode. Leaving invitation mode invalidates unused codes. POST /admin/invites accepts an empty object to issue a 72-hour code once or an invitation ID to revoke it.

### Instance settings

GET /api/v1/admin/accounts includes settings for the name, default time zone for new gardens and account limit. POST /api/v1/admin/settings requires a recently authenticated administrator and replaces these three values. A null limit means unlimited. All accounts including administrators, pending applications and blocked users count toward the limit. Unredeemed invitations do not reserve a slot. A limit below current usage or an attempt to create another account at capacity returns 409 ACCOUNT_LIMIT. Existing gardens retain their own zone.

### Diagnostics

GET /api/v1/admin/diagnostics requires an active administrator. The tab refreshes every 30 seconds while visible. Metrics describe one API process, its working filesystem, the current PostgreSQL database and the duration of a single metrics query. The free space warning below 10% does not measure the PostgreSQL volume. Database outages can prevent authentication and appear as unavailable data. The readiness endpoint remains separate.

POST /api/v1/admin/smtp/verify accepts only an empty JSON object. A recent administrator session is required. The operator sets the destination in a mounted secret. Only fixed result codes return to the browser. The audit records who initiated verification without connection details or mail content.

### Personal data export
The profile panel reads GET /api/v1/exports and requests generation with POST /api/v1/exports and an empty object. One pending request per account is reused. A new request replaces the previous completed snapshot. GET /api/v1/exports/{id}/{format} serves a private JSON or CSV attachment for the active requester for 24 hours after completion. A missing, expired or foreign ID returns 404. No public links are issued.
