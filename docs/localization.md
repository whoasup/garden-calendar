# English and Russian localization

Use next-intl with the Next.js App Router. All development documentation, OpenSpec artifacts, prompts, test descriptions and operator instructions stay in English. Runtime messages and species values are the bilingual data files.

## Selection and persistence

- Support en and ru only. The URL controls the current page. On a visit to /, choose a valid saved preference, then the best supported Accept-Language range using quality weights and region fallback, then en. Ignore disabled ranges with q=0 and invalid saved values.
- A visible language selector is available on the landing page, login, dashboard, Wiki and error views. Use language names in their own language, not flags. Persist explicit selection on this device in a non-sensitive plant_locale cookie for one year, Path=/, SameSite=Lax and Secure in production. Reading a shared link alone need not change the saved preference. Signing out keeps the preference.
- Keep route, plant ID, recognized filters and validated return destination. A dirty editor prompts for discard before navigating. Cancel keeps the current page, language and draft. Clear passwords during language changes. Do not persist sensitive fields in query strings or local storage.
- Server and browser must select the same catalog, document language, locale and initial reference date. Use en-US or ru-RU presentation for dates and number formatting. The URL codes remain en and ru.

## Message and content boundaries

The paired starter catalogs live in docs/messages/en.json and docs/messages/ru.json. Move them into the web source tree or generate runtime files from one maintained pair. Add missing control labels and test coverage when building components. Never send API diagnostic messages, raw error codes or ICU keys straight to the interface.

| Data | Rule |
|---|---|
| Navigation, SEO, titles, accessible labels, tooltips, placeholders, prompts, loading, errors, toasts | Localize both server and client output |
| Error.code and Error.fields | Map to errors.* and validation.* keys. Unknown errors use errors.INTERNAL |
| Species names | Select names[locale]. Display latinName unchanged. Search all three names in either language |
| Plant name, description and care notes | Owner content. Preserve exact saved language when the interface changes |
| Dates | Store ISO date-only strings. Format from calendar components, never with implicit device-zone conversion |
| Relative day labels | Use ICU plural rules and the server's signed deltaDays. Use a dedicated tomorrow label for +1 |
| API paths, IDs, enum values and session keys | Remain language-independent |

Use ICU parameters for variables. Validate both catalogs at build time by comparing full key paths, argument names, types and required plural categories. English uses one and other. Russian integer messages need one, few, many and other. Test 1, 2, 5, 11, 21, 22, 25 and 101. Keep full phrases in the catalog. Translate all eight icon names for the picker. Catch missing keys in development and fail CI. An unexpected missing runtime translation falls back to English with a redacted diagnostic.

Use one typed locale definition and one routing helper. Include locale in query keys only when the response varies by language. All species responses contain both common names, so changing display language does not mutate the stored collection. A new locale requires registration, a complete catalog, common names, metadata and a matching test matrix.
