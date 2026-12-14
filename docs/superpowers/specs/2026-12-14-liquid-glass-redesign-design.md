# Liquid glass redesign + navy/logo-yellow palette — design

Date: 2026-12-14 · Repo: `forsa-frontend` · Status: awaiting founder approval

## Intent — why

Forsa must look clearly more premium and modern than Doushesh (2.39★ TWA) at the
first impression in the store — the goal is to be the more attractive choice. The
founder finds the current look weak and the current blue/gold palette unconvincing.
Vehicle: **real liquid glass** — a surface that *refracts* (bends) what scrolls under
it like a lens, not the frosted CSS `backdrop-filter: blur()` look — plus a new palette.

## Decided by the founder

- **Palette: navy + logo yellow** (option 1 of the palette mockups,
  `.superpowers/brainstorm/…/palettes-v2.html`). Navy is the primary/action color;
  the logo's yellow (#FFCB00 — same as the logo, splash and manifest background) is
  the sparse accent: the main CTA («أضف إعلانك»), featured/«مميز» badges, highlights.
- **Glass placement** (the design approved 2026-12-14):
  1. Mobile bottom nav → a floating glass capsule, detached from the screen edges,
     fully rounded, with a small glass "drop" sliding under the active tab.
  2. Top search bar → a glass capsule; listing photos scroll under it and bend.
  3. Bottom sheets (filters, add-listing steps) open with a glass surface.
  4. Listing cards are NOT glass; they get larger photos, because the photos are what
     make the glass come alive.
  5. iPhone / non-Chromium: same layout with blur, no functional difference.
  6. Battery-saver / reduced-motion / reduced-transparency: the effect simplifies itself.
- **Approach: our own component + token reskin** (not a third-party liquid-glass
  library, not WebGL).

## Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| 1 | Own `<LiquidGlass>` component (SVG `feDisplacementMap` lens map in `backdrop-filter`) + recolor through the existing token layer in `globals.css` | Full control of cost on low-end Android, zero new deps; we write the component (prototype already proven) | **Chosen** |
| 2 | npm liquid-glass React package | Faster start, but extra DOM/WebGL weight, unlayered vendor CSS beats Tailwind (AGENTS.md §8.11), new dependency surface | Rejected |
| 3 | WebGL re-render of the page region | Heavy, fragile, breaks text selection/a11y | Rejected |

## Goals

- New palette applied app-wide through tokens — no per-component recoloring.
- Glass on the four surfaces above, real refraction in Chromium (Android TWA, Chrome).
- Low-end Android stays smooth: glass only on a few fixed surfaces, never per card.

## Non-goals

- Desktop layout redesign (header/sidebar) — desktop gets the palette only.
- Dark mode. Staff portals (`/admin`, `/agent`, `/accounting`, `/staff`) — palette
  only, no glass.
- Typography change (Cairo headings / Tajawal body stay).
- Backend changes of any kind.

## Anti-goals (failure even if it "works")

- Janky scrolling or input lag on a 2–4 GB Android phone.
- Glass that reads as a gimmick: illegible text over busy photos, or refraction so
  strong it distorts content.
- Any functional difference between browsers (glass is decoration only).
- Hardcoded per-category UI or touching catalog-driven rendering (AGENTS.md §4).

## Constraints

- Next.js 16 (read `node_modules/next/dist/docs/` before code), Tailwind v4,
  Arabic RTL with logical utilities only (`ms-/ps-/start-/end-`).
- `backdrop-filter: url(#svg)` refraction is Chromium-only; detection must not rely on
  `CSS.supports` (it reports `backdrop-filter` support for blur-capable engines too).
- Text on glass must keep WCAG AA contrast over any photo → the glass carries a light
  tint + text color with sufficient contrast; never pure-transparent.
- `npx tsc --noEmit` + `npm run build` green per step; browser check against the live
  dev API; one commit per step after the founder verifies (AGENTS.md §1, §5).

## Design

### A. Palette (tokens only)

`src/app/globals.css` already reskins by token (the "Stitch" block remaps the `blue-*`
and `orange-*` scales). This step re-points them:

- `blue-*` and `orange-*` ramps (50→900) → one **navy ramp** anchored at
  `600 = #0F2A5F` (lighter stops for tints/rings, darker for hover/pressed). Every
  existing `text-blue-600`, `bg-orange-500`, `ring-blue-100`, `border-orange-400`
  follows automatically (~1,400 usages, zero class edits).
- Gold stops (`yellow-300/400/500/900`, `amber-400`, `--color-gold*`,
  `--color-secondary`) → **logo yellow** `#FFCB00` with matching soft/deep stops;
  text on yellow = navy (`#0F2A5F`), never white.
- Semantic aliases `--color-primary`, `--color-ink`, `--color-surface` updated; body
  background warms slightly (`#F6F5F1`, as in the mockup).
- Status colors (amber warnings, red errors, green success) are NOT touched.
- Hardcoded brand hex outside the tokens is updated by hand: `manifest.ts`
  `theme_color`, `offline/page.tsx`, `lib/map.ts` `MAP_CLUSTER_COLOR`,
  `CarDamageDiagram.tsx`, `wizard/schema.ts` (PAINTED stroke). The admin ad-gradient
  presets in `admin/advertisements/page.tsx` are content choices, left alone.

### B. `<LiquidGlass>` component (`src/components/ui/LiquidGlass.tsx`)

- Client component wrapping its children in a surface whose backdrop is refracted.
- Builds a displacement map for its OWN size (rounded-rect signed distance, circular
  bezel profile — the prototype's `lensMap`), injects one `<filter>` into a shared
  hidden `<svg>`, and sets `backdrop-filter: url(#id) saturate(…) brightness(…)`.
- `ResizeObserver` regenerates the map on size change (debounced; cached by
  `w×h×radius` so identical surfaces share one filter).
- Props: `radius`, `bezel` (refraction band width), `strength` (displacement scale),
  `tint`, `className`, `as`. Specular edge = inset box-shadows (no images).
- **Tiered fallback**, decided once on the client:
  1. Chromium + no reduced-motion/transparency + not Save-Data → refraction.
  2. Otherwise → `backdrop-filter: blur(16px) saturate(1.5)` (+ `-webkit-` for Safari).
  3. `prefers-reduced-transparency` → near-opaque tint, no backdrop filter.
  SSR renders tier 2 so there is no flash of unstyled chrome.
- Map generation runs off the critical path (`requestIdleCallback`, fallback timeout).

### C. Bottom nav (`src/components/layout/BottomNav.tsx`)

- Becomes a floating capsule inset from the screen edges and the bottom safe area
  (`env(safe-area-inset-bottom)`), fully rounded, wrapped in `<LiquidGlass>`.
- The current "street lamp" indicator is replaced by a small glass **drop** pill that
  slides under the active tab (same measured-rect positioning and spring curve that
  exist today; instant under reduced motion).
- Center «+» (add listing) stays the prominent action, in logo yellow with navy icon.
- Page bottom padding adjusted so the last content row is not hidden under the capsule.
- Hidden routes (`/m/`, `/agent`, `/accounting`, `/staff`) unchanged.

### D. Top search (`src/components/layout/Header.tsx`, the "Mobile search bar" block)

Mobile has TWO top bars. The search lives in `Header` (homepage and top-level browse
pages; today a `bg-white/70 backdrop-blur` sticky header). Inner pages hide it and
show `MobileTopBar` instead (back button + page title, solid brand color).

- The Header's mobile search field becomes a glass capsule floating over content
  (content scrolls under it); logo mark at its start. Behavior (routing, query,
  `handleSearch`) unchanged.
- *Builder's call (flagged):* `MobileTopBar` stays a **solid navy** bar, no glass. Its
  code documents why it is solid on purpose — it is chrome that must not change color
  with what scrolls under it, and its white title would lose contrast on glass. It only
  picks up the new navy through tokens.

### E. Bottom sheets

- Existing mobile sheets (filters, `ClusterListingsSheet`, add-listing wizard steps —
  exact list inventoried in the plan) get a glass surface for their panel header/handle
  area; the scrolling body stays opaque white for legibility.

### F. Listing cards (`src/components/listings/ListingCard.tsx`)

- Larger photo (taller aspect), price in navy, «مميز» badge in logo yellow,
  softer card shadow. No glass on cards.

## Delivery — steps, each its own commit after founder browser check

1. Palette tokens + hardcoded hex.
2. `<LiquidGlass>` component + a dev-only preview page (not shipped in nav).
3. Bottom nav capsule + drop.
4. Top search capsule.
5. Bottom sheets.
6. Listing cards.
Before/after screenshots on a phone-sized viewport each step; a low-end-device
performance check (scroll smoothness with the glass visible) before step 3 ships.

## Calls made while writing this up (founder: check these)

- Inner-page title bar (`MobileTopBar`) stays solid navy, not glass (see D).
- The component preview page (step 2) is dev-only (`NODE_ENV !== 'production'`),
  never linked from the app.
- Staff portals get the palette (tokens are global) but no glass.

## Left to the builder

- Exact navy ramp stops and yellow soft/deep stops (anchor colors are fixed above;
  stops must keep AA contrast for the text roles they serve).
- Default `bezel`/`strength`/`tint` values (start from the prototype: bezel ≈ 24px,
  scale ≈ 60–70) tuned on a real phone.
- Chromium detection method (UA-CH `navigator.userAgentData.brands` with UA fallback).
- The inventory of bottom sheets in step 5.
