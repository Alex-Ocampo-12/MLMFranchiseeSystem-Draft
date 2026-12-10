# Marinduqueño’s Litson Manok — frontend draft

Expo SDK 57 · React Native · TypeScript · Expo Router · NativeWind 4 / Tailwind 3 · Lucide.

## Run
Use Node 22.13 or newer. From this directory:
```powershell
npm.cmd install
npm.cmd run start
```
Scan the terminal QR code with a compatible Expo Go on Android. The phone and computer must be on the same network. If LAN access is blocked, try `npx.cmd expo start --tunnel`.
For browser development: `npm.cmd run web`. For an attached Android emulator/device: `npm.cmd run android`.

Sign in with a seeded account below, or any valid email and a password of at least six characters. The login fields start empty. This is simulated authentication; no credentials are transmitted and no Supabase project is configured. Visible demo controls remain in UserDropdown.

## Included
- AuthLayout, AppLayout, AppSidebar / phone drawer, AppHeader, UserDropdown, LoginPage and LoadingScreen.
- Route-derived PageBreadcrumb, browser title/meta, Back fallback, access-aware menus and direct-route guards.
- Dashboard, searchable/filterable/sortable/paginated Franchisee Records, owner detail and branches, Prospects, and construction month/agenda calendar with inclusive multi-day events.
- Shared Input, Button, Label, SectionHeader, SearchableSelect, ModalSelect, Modal/ConfirmationModal, CardCount/CardContainer/Card, BadgeCount/StatusBadge, pagination table/list, loading/error/empty states and skeletons.
- Create/edit owners, branches, prospects and construction events. Form errors keep entered values, submitting locks dismissal/actions, and successful edits update shared summaries.
- The user menu includes Normal, Empty and Error demo scenarios plus a confirmed reset.
- Figma business navigation with Coming Soon routes for unfinished modules, plus Administration → Users. Admin Role Settings is internal Users navigation.
- Role templates, per-user custom access, and a reusable dependency-aware PermissionSelector backed by in-memory services.
- FPrime-inspired Chip and IconButton, anchored account dropdowns, Outfit/Plus Jakarta Sans typography, and animated sidebar/groups/dialogs.
- Hover-expanded sidebar with hidden scrollbar and directional scroll cues; equal-width desktop login panels with the supplied chicken image; shared TextArea and anchored web comboboxes. Filters expand inline across screen sizes.

## Organization
- `src/app/`: thin Expo Router entries and route layouts.
- `src/pages/`: feature screens and feature-specific forms.
- Feature dialogs live in their module's `modal/` folder; ProspectsModal handles viewing, adding and updating.
- `src/layout/`: application/authentication shells and user navigation.
- `src/config/authorizeMenus.ts`: menu paths, labels, Lucide icons, access requirements and badge keys.
- `src/enums.ts`: AuthAccess and shared domain enums.
- `src/components/`: reusable native controls and display components.
- `src/hooks/`: pagination, request lifecycle, responsive layout and shared data subscriptions.
- `src/services/contracts.ts`: frontend service contracts.
- `src/services/index.ts`: public adapter selection; currently reexports mock services.
- `src/services/authService.ts`: explicit in-memory auth adapter and contract.
- `src/mocks/`: fixtures, async mock adapters, revision subscription and scenarios.
- `src/utils/`: display formatting, collection operations and temporary ID creation.

## Naming and formatting

Page implementations, components and layouts use PascalCase filenames. Hooks, utils and supporting modules use camelCase filenames, and source subfolders use camelCase. Expo Router entries keep their URL filenames and required conventions (`index.tsx`, `_layout.tsx`, `[id].tsx`, `+not-found.tsx` and route groups); the construction calendar URL remains `/franchisees/construction-calendar`.

Brand assets live in `public/images/`. Native screens use static image imports so the same files are bundled on Android and web.

Open this folder as your editor workspace to apply `.vscode/settings.json`: the built-in TypeScript formatter runs on save with two-space indentation and CRLF line endings. Select the workspace TypeScript version if prompted. `.editorconfig` documents the same settings for other editors, and `.gitattributes` preserves CRLF for TypeScript files in Git.

```powershell
npm.cmd run format
npm.cmd run format:check
```

These commands use the installed TypeScript language service formatter, matching the editor's formatter without another formatting dependency. `format:check` reports differences without modifying files. Generated Expo types and build output are excluded.

## Styling
Follow [shared UI standards](docs/uiStandards.md) for sizing, focus/hover states, typography, spacing, radii and component props. These conventions adapt FPrime's controls for native and web.

`global.css` is the source of truth for brand/secondary steps 25–950 and surface/text/border tokens. `tailwind.config.js` maps them to utilities such as `bg-brand-700` and `text-secondary-800`.
NativeWind makes these styles available on native and web. `useToken` resolves the same variables for Lucide and controls requiring color props; its web implementation uses CSS variables directly. No duplicate JS palette is maintained.

Outfit is the primary font; Plus Jakarta Sans is secondary. Web motion uses Framer Motion, while Android/iOS use Reanimated through platform-specific shared wrappers. Both honor reduced motion. Web scrollbars are customized; native scroll indicators follow the platform.

## Mock behavior and future Supabase integration
Records and demo sessions exist only in memory. Reloading restores fixtures and signs out. Signing out clears navigation/query state, but records remain until reload/reset. All sample calculations use October 20, 2026; change `src/config/demo.ts` to move the reference date.
Seeded users are `joyce@mlm.demo` (administrator), `mark@mlm.demo` (manager), and `sarah@mlm.demo` (staff); any password of at least six characters works in this mock. Role changes update users following that role; custom overrides remain separate. Permission normalization includes required parent/view access and removes dependent actions when view access is removed.
List services accept the same query shape: search, page/page size, sorting and filters. Search/filter/sort/page-size changes reset page one. Record navigation preserves the collection query and scroll position in the current session.
Owners and branches are separate records joined by IDs. Construction events reference both. Calendar requests query date-range overlap before rendering; end dates are inclusive. Dates are YYYY-MM-DD for business dates; timestamp formatting uses Asia/Manila. Currency displays PHP and missing amounts display an em dash.
When integrating Supabase, implement the service contracts and swap the public exports. Replace shared workspace subscriptions with a cached Supabase source and replace the auth adapter. Map database rows to domain types at that boundary. Generate database types from the eventual schema; fixtures are not SQL migrations. Real data authorization must be enforced through Supabase RLS as well as the UI access checks.

## Validation
```powershell
npm.cmd run typecheck
npm.cmd run lint
npx.cmd expo install --check
npm.cmd run export:web
npm.cmd run export:android
```
If this Windows environment prevents Hermes from writing a temporary .hbc file, Android JavaScript-only bundling can be checked with `npm.cmd run export:android -- --no-bytecode`. This does not replace an Expo Go device run.
Web and Android exports have separate folders under `dist/`.

## Web hosting
The web output is a single-page application. Configure the host to serve `index.html` for non-asset application routes. Authenticated unfinished/unknown module routes display Coming Soon; signed-out unavailable routes use the not-found page. No hosting configuration has been deployed.

See [implementation plan](docs/implementation-plan.md) and [validation record](docs/validation.md).
