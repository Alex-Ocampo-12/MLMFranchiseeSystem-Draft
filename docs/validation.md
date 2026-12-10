# Validation record
Implementation: frontend draft only. No database or production services changed.

## Commands
- `npm.cmd run typecheck`: passed.
- `npm.cmd run lint`: passed with no errors or warnings.
- `npx.cmd expo install --check`: pinned packages match Expo SDK 57's bundled dependency map. The check ran offline; the online well-known versions endpoint was unavailable.
- `npm.cmd run export:web -- --max-workers 2`: passed; output in `dist/web`.
- `npm.cmd run export:android -- --max-workers 2`: passed, including Hermes .hbc output in `dist/android`. The sandbox initially denied Hermes temporary-file writes; running this export outside the sandbox resolved it.

## Browser walkthrough
- Rendered the branded login and dashboard at the default 1280 × 720 viewport.
- Inspected 390 × 640 phone and 768 × 640 tablet frames. Used keyboard navigation to sign in and open the phone drawer and Records page.
- Refined phone collection scrolling after observing the heading/footer leave too little space for records: the page heading, toolbar, items, and pagination now share one virtualized scroll owner.
- Navigated to Records page two; searching for Ana produced page one with one match. Combining it with Inactive produced the empty state.
- Edited Ana's name; the profile heading, breadcrumb, browser title, and returning collection reflected the change. Back preserved the search.
- Created Demo Owner QA through the form: owner count increased 18 → 19 and the new record appeared. Confirmed Reset restored 18 owners and 24 branches.
- Opened a direct `/franchisees` route while signed out; sign-in returned to `/franchisees`.
- Verified October 20 has four overlapping construction events; the agenda includes ranges beginning before the month and ending in the next month.
- Switched the calendar to Error, observed readable failure/retry feedback, then restored Normal and observed data recovery.
- Browser metadata updated on login, dashboard, records, profile, and construction screens.

## Remaining verification and limitations
- No physical Android device or emulator was used. Expo Go native sheets, soft keyboard behavior, hardware Back, and native accessibility still require a device walkthrough. Browser sizing is not Android device validation.
- No Supabase authentication, RLS, database schema, storage uploads, hosting, or deployment was configured.
- Mock changes and auth sessions are in memory. These checks do not establish production authentication or data security.
- Dependency installation reported 36 audit findings (15 moderate, 21 high). Automatic/breaking audit fixes were not applied; dependency security review remains separate from this draft implementation.

## Navigation, permissions and component refinement — October 20, 2026

- Typecheck and lint passed; all 115 TypeScript files passed two-space/CRLF formatting checks. Updated web and Android JavaScript exports (`--no-bytecode`) passed.
- Compared the live Figma menu tree and FPrime's header, dropdown, permissions, Chip and feature-modal patterns with the draft.
- Verified animated sidebar width transitions, nested group expansion, and exact Coming Soon route/title handling for Invoices.
- Checked Users → Admin Role Settings navigation, permission prerequisites/removal, role propagation and custom user overrides. Reset mock fixtures afterward.
- Verified the anchored account dropdown's keyboard navigation and Escape focus restoration on desktop and inside the phone drawer; Escape leaves the drawer open.
- Reviewed phone layouts at 390 × 844, including wrapped prospect chips and the access modal. Confirmed desktop role settings scroll within the app at 1440 × 1000.
- Verified ProspectsModal switches from view to update with prefilled data; no prospect changes were saved.
- Confirmed Outfit and Plus Jakarta Sans registered weights in computed browser styles. Exports bundle only the eight requested font files.
- Web animation uses Framer Motion; native animation uses Reanimated. Physical-device behavior remains unverified.

## Screenshots
- [Desktop dashboard](screenshots/dashboard.png)
- [Phone/tablet dashboard review](screenshots/responsive-dashboard.png)
- [Revised phone Records layout](screenshots/phone-records.png)
- [Updated role settings and sidebar](screenshots/admin-role-settings.png)
- [Phone access editor](screenshots/phone-user-access.png)
- [Equal-width login panels](screenshots/login-split.png)
- [Anchored prospect filter](screenshots/prospect-filter-dropdown.png)
- [Phone inline filters](screenshots/phone-inline-filters.png)

## Sidebar, login and scrolling — October 21, 2026

- Lint, typecheck, formatting (121 TypeScript files), web export and Android JavaScript export passed. The sandbox initially blocked a generated web asset directory; the approved export completed successfully.
- Compared FPrime's AppSidebar, SearchableSelect and TextArea before implementing the changes.
- Verified equal-width login panels, the image overlay, empty sign-in fields and removal of promotional/demo notices outside UserDropdown.
- Confirmed all sidebar groups start open, scrollbar width is none, and top/bottom cues update at scroll boundaries.
- Confirmed the collapsed rail expands from 80px to 280px on hover while the header/page keeps its position, then collapses on pointer exit.
- Verified dashboard scrolling and single-owner collection scrolling through pagination on a 390 × 844 phone viewport.
- Verified inline filters and anchored searchable options on desktop and phone, with no filter dialog or horizontal page overflow.
- Selected Website through search and keyboard controls, then cleared filters. Confirmed Escape closes a select inside ProspectsModal without closing the form.
- Confirmed the shared Notes TextArea uses Outfit, a 96px minimum height and an 8px border radius. No records were saved during this walkthrough.

## AppLayout scroll correction — October 21, 2026

- Lint, typecheck, formatting (125 TypeScript files), web export and Android JavaScript export passed. Physical-device navigation and scrolling still need an Expo Go walkthrough.
- Replaced the main group's height-constrained nested Stack with Slot inside AppLayout's AppContentScroller. Dashboard, detail, calendar, role settings and Coming Soon no longer wrap themselves in a ScrollView.
- PaginatedTable and PaginatedList now render the bounded current page in normal flow. No max-height or internal vertical scrolling remains in either collection.
- At 1280 × 720, the AppLayout scroller spans x=280 to x=1280 and y=76 to y=720. Dashboard has only that content scroller plus the independent sidebar; the scrollbar is outside ScreenContainer padding.
- Selected 24 rows: all 18 franchise owners rendered, page height grew to 1844px, and the outer scroller reached the footer at offset 1200. Opening Sofia's profile and returning restored that offset. Restored the six-row setting afterward.
- Confirmed both sidebar cues span the 280px menu viewport and sit exactly at its top/bottom boundaries. Explicit positioning and token-based gradients keep them independent of Tailwind watcher state.
- Login panels each measured 640px at a 1280px viewport; verified the token-based green gradient covers the image panel.
- At 390 × 844, the only page scroller is Application content, spanning the workspace width; document width stays 390px.

`responsive-preview.html` is a development-only review harness for a local Expo server on port 8092. It is outside the app bundle.
