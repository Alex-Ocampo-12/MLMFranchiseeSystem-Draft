# MLM frontend draft
Scope: SDK 57 React Native + TypeScript, NativeWind 4 / Tailwind 3, Expo Router, Lucide. Only this repository is affected. No Supabase connection or database changes.

Build: branded AuthLayout/AppLayout; shared authorizeMenus and AuthAccess; PageBreadcrumb and browser metadata; responsive sidebar/drawer; UserDropdown; Login/Loading; Dashboard, Records/detail, Prospects, Construction month/agenda. Shared form, selection, pagination, card, skeleton and modal components.

Mocks: async service contracts, linked fixtures, shared revision subscriptions, consistent reference date, in-memory mutations and reset, normal/empty/error scenarios. Supabase adapters can later implement the contracts; fixtures do not prescribe the SQL schema.

Validation: TypeScript, Expo lint, SDK dependency check, web export, Android JavaScript export, focused browser interaction/resize review where available. A device run remains necessary to confirm Android native behavior.

Status: implemented. Web and full Android/Hermes exports pass; see [validation record](validation.md) for browser walkthroughs and remaining device checks. Mock service adapters own new IDs, preserving a create/update boundary for future Supabase adapters.
