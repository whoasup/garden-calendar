# Public project page and languages

## Purpose

Visitors can understand the product without an account and choose English or Russian before signing in.

## ADDED Requirements

### Requirement: I01 Locale resolution

The system SHALL support en and ru with stable prefixed URLs.

#### Scenario: I01.1 First visit

- **WHEN** a visitor opens / without a preference using ru-RU
- **THEN** the response redirects to /ru

#### Scenario: I01.2 Preference

- **WHEN** a visitor previously selected English and returns to / with Russian browser settings
- **THEN** the response redirects to /en

#### Scenario: I01.3 Direct link

- **WHEN** a visitor with English preferences opens /ru/login
- **THEN** the initial document language and page content are Russian

#### Scenario: I01.4 Fallback

- **WHEN** the browser requests only unsupported languages at /
- **THEN** the destination is /en

#### Scenario: I01.5 Unknown prefix

- **WHEN** someone requests /fr/wiki
- **THEN** the site returns 404 without a redirect loop or private lookup

### Requirement: I02 Language switch

The system SHALL preserve the logical destination and switch all interface messages together.

#### Scenario: I02.1 Preserved location

- **WHEN** the owner switches languages on a filtered list or a Wiki entry
- **THEN** the destination retains the route, ID and allowed query state and changes the locale

#### Scenario: I02.2 Unsaved form

- **WHEN** a dirty editor would be replaced by a language change
- **THEN** the owner can cancel without losing input or confirm discard before switching

#### Scenario: I02.3 Catalog drift

- **WHEN** one language lacks an active key or a mandatory plural branch
- **THEN** CI rejects the affected catalog

#### Scenario: I02.4 Moscow dates

- **WHEN** a language switch occurs after Moscow midnight
- **THEN** both languages show the same calendar date, deadline and status with localized wording

### Requirement: L01 Public project overview

The system SHALL explain tracking to guests without exposing private data.

#### Scenario: L01.1 Anonymous visit

- **WHEN** a guest opens either localized home page with JavaScript disabled
- **THEN** the HTML explains the collection, reminders, quick watering, history and Wiki and links to localized sign-in

#### Scenario: L01.2 Public boundaries

- **WHEN** public HTML, metadata, serialized state and sitemap are inspected
- **THEN** only public examples and public URLs are present, with no personal records or session data

#### Scenario: L01.3 Discovery

- **WHEN** the localized landing page is requested
- **THEN** its title, description, canonical URL, alternate language links and document language match the published route

### Requirement: T01 Catppuccin appearance

The application SHALL offer Latte and Mocha on every localized screen, including private server-rendered views.

#### Scenario: T01.1 Initial appearance

- **WHEN** a guest visits without a saved preference
- **THEN** Latte is used in light mode and Mocha in dark mode without a flash of the other palette

#### Scenario: T01.2 Remembered selection

- **WHEN** the user selects Mocha or Latte and switches locale, reloads or signs out
- **THEN** the selected palette survives all transitions and the accessible control offers the other theme

#### Scenario: T01.3 Private content

- **WHEN** the owner edits a plant or opens the watering history
- **THEN** controls, popovers, overlays and status indicators inherit the theme and remain usable with a keyboard
