# User experience

All quoted labels illustrate the English locale. The Russian interface uses the corresponding message catalog. Use Catppuccin Latte and Mocha palettes with accessible contrast adjustments, neutral surfaces, green primary actions and Lucide icons. The first visit follows the browser color scheme. Explicit choices persist across navigation, language changes, reloads and logout. Use the locally bundled Manrope and Lora fonts.

## Public page

A compact header contains the project name, language selector and owner sign-in. The first screen answers what is due today, with a brief description and a sign-in action. Show a clearly labeled fictional plant card, isolated from the owner's records. Explain individual intervals, due and overdue badges, one-tap logging, undo, history and the personal Wiki. End with a sign-in link. No sign-up button, real counts, private screenshots or external tracking are required.

## Login and navigation

Use a single column up to 400 px wide, username and password labels, password visibility toggle, autocomplete=username and current-password, Enter submission, inline errors, retry and a link home. Clear passwords after failures. Disable repeated submission and announce feedback. Show the language selector before login.

After authentication show Dashboard, Plant Wiki, language and sign-out controls on every private page. Indicate the current destination through text and aria-current. On compact screens keep both main destinations reachable without precision tapping.

## Dashboard

Show the Moscow date and time-zone label, Add plant, name search, clear control and four wrapping filter buttons with counts. Use aria-pressed. Clearing q retains the filter. Reset clears both. After creation reveal the saved card in the unfiltered list. Preserve current filters after edits.

| Filter | Indicator | Icon | Style |
|---|---|---|---|
| All | Total matches | Layers | Neutral |
| Overdue | Overdue by 2 days | TriangleAlert | Red |
| Today | Water today | Droplets | Amber |
| Later | Tomorrow or In 5 days | CalendarDays | Green |

Each card shows its chosen icon, linked name, status, up to two lines of description, interval, last date, next date and a full-width Water action. Use exact dates and include the year across calendar boundaries. The card menu provides history, edit, Wiki and delete. Never nest interactive controls. Keep names readable through wrapping.

Example for March 18, 2026 — Window ficus, every seven days, last watered March 10, next due March 17, overdue by one day. Tapping Water shows pending immediately and disables repeat taps. After success show the new March 25 deadline, Watered today and an accessible ten-second Undo. An exact repeat shows Already recorded without undo for another device's action. Preserve focus if the card moves or leaves a filter.

## Adding or editing a plant

Start with a searchable directory, two-line localized and Latin results and an always-visible manual path. An empty collection search can seed the picker. Copy the chosen localized name and icon to the draft. Confirm replacement of edited draft fields when switching species. Keep manual entry usable on a directory error.

| Input | Behavior |
|---|---|
| Name | Required, 1–80 code points after trimming |
| Icon | One selected from leaf, sprout, flower, flower-2, tree-pine, tree-deciduous, trees and clover. Default leaf |
| Description | Optional plain multiline text, up to 2,000 characters |
| Interval | Required whole days 1–365, blank initially, numeric keyboard |
| Last watered | Required at creation, blank initially. Date picker and explicit Today shortcut use the Moscow date |
| Next watering | Read-only preview based on valid values, reconciled against server response |

Show errors by field and move focus to the first invalid input. Confirm discard on dirty close. On edit the species association is fixed and the date links to history correction. Confirm deletion with name, description where relevant and an explicit warning about all history and notes. Focus Cancel by default.

## History and Wiki

History shows all dates newest first. Offer correcting the latest event and undo with a preview of the restored deadline. Keep the last remaining event correctable and explain why deletion is disabled. A missed watering must be later than the latest entry and no later than today. Disable when there is no available day. The quick toast undo requires no second confirmation. History removal requires confirmation.

The Wiki index is an alphabetical directory of added instances, with name search, icon, optional species subtitle, description excerpt and detail link. Same-name instances remain separate. A manual plant has no forced species subtitle. Empty Wiki links to the dashboard add flow. No results offers clear search.

The article presents a return link, heading, full description, species names where available, interval, last and next dates, status, private care notes, Edit and a path to history. Preserve note line breaks. Display an explicit empty-notes state. The editor is a dedicated route with the shared form, a notes textarea up to 10,000 characters, Save and Cancel. Keep owner text as plain text. A successful save returns to the article. A conflict retains a local draft and offers compare, reload or a deliberate retry against the fresh version. Never silently overwrite a newer watering.

## Responsive and failure states

- Target a bounded 1440 px container, gutters 16–32 px and gaps 16 px. Use 1, 2, 3 and 4 card columns beginning at 320, 640, 960 and 1280 px. Never substitute a desktop table. Use an article width near 72 characters and a single readable form column.
- Use a full-height scrolling Sheet or Drawer for dashboard forms below 640 px and a Dialog up to 560 px above it. Wiki edits remain full pages. Keep actions reachable above the software keyboard, support safe areas and avoid horizontal overflow.
- Touch targets at least 44 CSS px square, visible keyboard focus, labeled fields, 4.5:1 normal-text contrast, reduced motion, live announcements and accessible names for icon actions. Hide decorative icons. Restore focus after dialogs and move it predictably after filtering.
- Distinguish loading, empty collection, empty filter, no match, offline, stale, service outage and unavailable plant. Retry without erasing an active draft unless authentication has expired. Disable unsafe writes with stale data. Never queue offline mutations.
