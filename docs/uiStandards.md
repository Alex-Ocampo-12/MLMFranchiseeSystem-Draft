# Shared UI standards

The frontend reference is FPrime's `fprime.client/src/components/`: Button, InputField, Label, SectionHeader, SearchableSelect, ModalSelect and DialogHeader. Their sizing, state feedback, spacing and Lucide conventions are adapted to React Native and NativeWind. MLM keeps its own brand palette.

## Dimensions and type

- App-defined corners use `rounded-lg` (8px), including controls, cards, badges and modal surfaces. Joined surfaces use `rounded-t-lg` or `rounded-b-lg`. Do not introduce `rounded-xl`, `rounded-2xl`, arbitrary radii or another radius scale.
- Standard inputs, select triggers and buttons are 44px high. Button `md` is 48px; `xs` and `sm` change padding while retaining a 44px minimum target.
- `text-sm` (14/20) is the default for labels, inputs, buttons and primary record text. Use `text-xs` (12/16) for secondary metadata, hints and badges. Do not introduce 9px, 10px or 11px text.
- Labels and buttons use `font-medium`. Section titles use `text-sm font-semibold`, dialog titles `text-base font-semibold`, and page titles `text-xl sm:text-2xl font-semibold`.
- Icons use Lucide with a stroke width of 2. Control and section icons are 16px, navigation icons 20px. Icon-only buttons must have an accessibility label.
- NativeWind's `inlineRem: 16` matches browser rem sizing, so Tailwind spacing, text and control sizes have the same base across platforms.
- Use the shared Text wrapper: Outfit is primary, Plus Jakarta Sans (`font-secondary`) is secondary. Registered font files provide regular, medium, semibold and bold weights on both platforms.

## Interaction states

- Inputs and select triggers show a brand border and a subtle 3px ring when focused on web. Validation errors retain their error border and use a red focus ring.
- Input wrappers own the focus visual; inner text inputs remove the browser outline. Preserve caller `onFocus`, `onBlur`, text input props and style overrides.
- Buttons have separate normal, hover and pressed colors. Disabled/loading buttons block actions and do not receive interactive hover classes. Loading keeps the accessible label.
- Keyboard focus on other interactive controls uses a visible brand ring. Use inset rings where a containing list clips outer rings.
- Password visibility controls remain keyboard accessible and restore focus to the text input.

## Shared component props

- Button: `variant` (`primary`, `outline`, `striped-outline`, `text`, `danger`), `color` (`primary`, `secondary`, `red`), `size` (`xs`, `sm`, `md`), `icon`, `iconSize`, `iconPosition` (`start`, `end`, `icon-only`), `loading`, `disabled`, plus native Pressable props.
- Input: native TextInput props plus `label`, `required`, `error`, `hint`, `icon`, `suffix` and wrapper `className`.
- SearchableSelect: `label`, `required`, `error`, `value`, `options`, `placeholder`, `disabled`, `onChange`. Web uses an anchored, searchable combobox with keyboard navigation; native expands an inline searchable option list. Use ModalSelect only for deliberate modal selection flows.
- TextArea: shared Input styling with multiline text, `rows`, `disabled`, `readonly`, `isLoading`, error/hint/required, and native TextInput props. RecordForm routes textarea fields through this component.
- Modal: `title`, `subtitle`, `icon`, `size` (`sm`, `md`, `lg` on web), `busy`, `isOpen`, `onClose`, `children`. Both platforms share DialogHeader. Mobile sheet chrome follows the operating system.
- SectionHeader: `title`, `description`, `icon`, `actions`, `visible`, `stackActions` (`false`, `true`, `mobile`).
- Chip: `label`, semantic `color`, `variant` (`filled`, `outlined`), optional Lucide `icon`/`iconPosition`, `dot`/`dotPulse`, `disabled`, styling overrides, and optional `onPress`/`selected`. Interactive chips retain a 44px target. StatusBadge delegates to Chip.
- IconButton: accessible `tooltipTitle`, Lucide icon, semantic color, loading/disabled states, optional badge and visible label.

## Layout, motion and feature boundaries

- Keep sidebar expansion controls in AppHeader. The sidebar footer contains the account identity and anchored UserDropdown; remove promotional tagline cards.
- Sidebar submenus start expanded. Collapsed desktop navigation expands on pointer hover as an overlay, keeping page width stable. Hide sidebar scrollbars and show directional gradient cues only where more menu content exists.
- AppLayout owns the primary vertical ScrollView, from below AppHeader to the bottom of the workspace. Pages and paginated collections use normal document flow with no nested page scrollers or constrained table height. Render only the bounded current page (6/12/24 records); expand filters inline. ScreenContainer supplies width and padding without constraining content height. AppContentScroller restores route offsets; query changes scroll it to the top.
- Desktop authentication enforces 50% width/flex basis for each panel. The chicken photo sits below a green gradient overlay, logo and company copy on the left; phones use the single-column login form.
- Dropdowns support keyboard arrows, Escape, focus restoration and outside dismissal. Inside the phone drawer, the web dropdown portal stays inside its modal focus boundary.
- MotionView, AnimatedCollapse and PulseDot use Framer Motion on web and Reanimated on native. Honor reduced motion and keep native bundles free of DOM animation code.
- Keep feature modals in each feature's `modal/` directory. Pages own selection/open state; dialogs own form inputs and submission feedback. ProspectsModal supports view/add/edit without duplicating modal shells.
- AuthAccess and authorizeMenus define navigation and permission groups. Internal Admin Role Settings belongs under Users and remains hidden in the sidebar. Server authorization must eventually enforce the same permissions.

## Spacing and forms

- Use the Tailwind spacing scale: 4/8/12/16/20/24/32px. Related controls use `gap-2`; form fields use `gap-4`; page sections use 24px separation.
- Page padding is 16px on phones, 24px on medium screens, 32px on wide screens. Header edges follow the same padding.
- Dialogs use 20px body padding, 24px on wider screens, a bordered header and an icon-only close action. Form footers use a top separator and right-aligned, wrapping actions.
- Record forms use one column on phones and two on wider screens. Textareas span the full width.
- Native sheets use their own platform chrome; shared content spacing and typography match the web dialog.
- Let React Native Web's Modal manage focus and Escape for the top modal. Do not add a second document Escape listener: nested pickers must close without dismissing the parent form.

## Review record — October 20, 2026

- Compared FPrime's shared controls directly with MLM's primitives before changing them.
- Browser checks at 1280×800 and 390×844 confirmed responsive form columns and no horizontal overflow on the phone records screen.
- Computed styles confirmed 44px inputs/buttons, 14px input text, 8px radii and a 3px brand focus ring.
- Nested status picker: Escape dismissed only the picker and restored focus to its trigger while keeping the owner form open.
- Empty form submission displayed inline errors. No mock records were created during this check.
- Shift+Tab from the first input focused the close button and displayed its keyboard focus ring.
- Typecheck, lint, formatting check, web export and Android JavaScript export (`--no-bytecode`) passed.
- Android/iOS native appearance still requires an actual device review.
