# Liquid glass redesign + navy/logo-yellow palette — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-skin Forsa to navy + logo yellow and put real refracting liquid glass on the mobile bottom nav, mobile search and mobile sheets, with larger listing photos.

**Architecture:** Palette changes only the existing token layer in `src/app/globals.css` (Tailwind v4 `@theme` remaps), so ~1,400 color utilities follow with zero class edits. Glass is one client component, `<LiquidGlass>`, whose math lives in framework-free modules under `src/lib/liquid-glass/` (unit-tested with Node's built-in runner); the component turns that math into an SVG `feDisplacementMap` filter used by `backdrop-filter`, with a tiered blur/solid fallback.

**Tech Stack:** Next.js 16.5 (App Router), React 19, Tailwind v4, TypeScript, Node 24 `node --test` via `npm test` (built-in, native TS type-stripping — no new dependency; tests are `.mjs` importing `../src/…ts` with the explicit `.ts` extension).

**Spec:** `docs/superpowers/specs/2026-12-14-liquid-glass-redesign-design.md`

## Global Constraints

- Navy anchor `#0F2A5F` = primary/action (`--color-blue-600`, `--color-orange-500`, `--color-primary`). Logo yellow `#FFCB00` = accent; text on yellow is navy `#0F2A5F`, never white. Body background `#F6F5F1`.
- Status colors (red/green/amber warning utilities) unchanged; only the `yellow-*`/`amber-400` stops the gold block already pins move to yellow.
- No new npm dependencies. No backend change.
- RTL: logical utilities only (`ms-/me-/ps-/pe-/start-/end-`), never `ml-/left-` for direction-sensitive layout.
- Read the relevant guide in `node_modules/next/dist/docs/` before writing Next-specific code (route files, `notFound`).
- Glass is decoration only: no behavior may differ between the refract, blur and solid tiers.
- Glass never goes on listing cards, `MobileTopBar`, or staff portals (`/admin`, `/agent`, `/accounting`, `/staff`).
- Each task: `npm test` green, `npx tsc --noEmit` green, `npm run build` green (stop dev first; afterwards `rm -rf .next` and restart dev — AGENTS.md §7.6), browser check at 390×844 against the live dev API, then commit by explicit path ONLY after the founder verifies in the browser (AGENTS.md §1.3, §5.2). Push right after commit.

## Review Focus

1. **iOS Chrome / Edge on iOS (UA `CriOS`/`EdgiOS`) is WebKit, not Chromium** — must get the blur tier, not a broken `url()` filter. Pinned in Task 2 (`isChromiumEngine` tests).
2. **Text legibility on glass over a bright or busy photo** — the tint keeps AA for the nav labels and search placeholder. Pinned in Task 1 (contrast test includes navy-on-tint-over-white) and checked visually in Tasks 4–5 over the brightest homepage photo.
3. **Surface resized after mount** (rotation, font scaling, the drawer opening) — the lens map must follow the new size, not stretch the old one. Pinned in Task 2 (`lensMapKey` changes with size) and Task 3 (ResizeObserver regenerates; preview page has a resizable sample).
4. **Bottom nav capsule hiding the last row of content / the iPhone home indicator** — content stays reachable above the capsule and the capsule clears `env(safe-area-inset-bottom)`. Checked in Task 4 by scrolling every consumer tab route to the bottom.
5. **Low-end Android jank** — scrolling with glass visible stays smooth. Task 4 gate: Playwright + CDP `Emulation.setCPUThrottlingRate({rate: 4})`, auto-scroll home 3 s, p95 rAF frame delta ≤ 33 ms; founder confirms on a real phone.

---

### Task 1: Test harness + palette tokens

**Files:**
- Create: `src/lib/color-contrast.ts`, `tests/palette.test.mjs`
- Modify: `package.json` (script `"test": "node --test \"tests/*.test.mjs\""` only — Node 24 rejects a bare directory argument; verified 2026-12-14. It prints a harmless `MODULE_TYPELESS_PACKAGE_JSON` warning because `src/**/*.ts` is ESM in a typeless package; do NOT add `"type": "module"` to package.json, it would change how Next/PostCSS configs load), `src/app/globals.css` (token blocks), `src/app/manifest.ts` (`theme_color`), `src/app/offline/page.tsx`, `src/lib/map.ts` (`MAP_CLUSTER_COLOR`), `src/components/listings/CarDamageDiagram.tsx`, `src/components/listings/wizard/schema.ts` (PAINTED stroke/fill)

**Interfaces:**
- Produces: `contrastRatio(fgHex: string, bgHex: string): number` and `blendOver(fgHex: string, alpha: number, bgHex: string): string` in `src/lib/color-contrast.ts` (pure, no imports — Node must load it with type-stripping).

- [ ] **Step 1: Write `tests/palette.test.mjs`** — reads `src/app/globals.css` as text, extracts `--color-<name>: #xxxxxx` by regex, imports `../src/lib/color-contrast.ts`, asserts:
  - `--color-blue-600` === `#0F2A5F` and `--color-orange-500` === `#0F2A5F`, `--color-primary` === `#0F2A5F`
  - `--color-yellow-400` === `#FFCB00`, `--color-gold` === `#FFCB00`, `--color-gray-50` === `#F6F5F1`
  - contrast ≥ 4.5: white on `blue-600`; `blue-600` on white; `blue-600` on `yellow-400`; `gray-900` on `gray-50`; `blue-600` on `blendOver('#FFFFFF', 0.72, '#FFFFFF')` (glass tint floor)
  - contrast ≥ 3: `blue-600` on `blue-50` (chips/tints)
  - every `--color-blue-*` and `--color-orange-*` stop 50…900 exists and lightness is monotonic (50 lightest → 900 darkest)
- [ ] **Step 2: Run** `npm test` → FAIL (module missing / old hex values).
- [ ] **Step 3: Implement `color-contrast.ts`** (WCAG relative luminance) and add the `test` script.
- [ ] **Step 4: Re-point tokens in `globals.css`.** Navy ramp (both `blue-*` and `orange-*` get the same stops): 50 `#EEF1F7`, 100 `#D9E0EE`, 200 `#B3C1DC`, 300 `#8299C2`, 400 `#4D6BA3`, 500 `#24467F`, 600 `#0F2A5F`, 700 `#0B2150`, 800 `#081A40`, 900 `#05112B`. Yellow: 300 `#FFE27A`, 400 `#FFCB00`, 500 `#F0BD00`, 900 `#0F2A5F` (text on yellow); `amber-400` `#F0BD00`. Aliases: `--color-primary #0F2A5F`, `--color-gold #FFCB00`, `--color-gold-dim #F0BD00`, `--color-gold-soft #FFE27A`, `--color-gold-deep #0F2A5F`, `--color-secondary #FFCB00`, `--color-ink #101828`, `--color-gray-900 #101828`, `--color-surface` and `--color-gray-50 #F6F5F1`. Update the block comments to say navy/logo-yellow and why (founder pick 2026-12-14). Stops may be nudged only to satisfy Step 1's assertions.
- [ ] **Step 5: Hardcoded hex** — replace `#2563eb` with `#0F2A5F` in the five files listed (keep `#60a5fa` PAINTED fill → `#8299C2`). Leave `admin/advertisements/page.tsx` gradient presets alone (content, per spec).
- [ ] **Step 6: Run** `npm test` → PASS; `npx tsc --noEmit` → exit 0; `npm run build` → exit 0.
- [ ] **Step 7: Browser check** (390×844 and desktop): `/`, `/listings`, a listing detail, `/account` while logged in, `/terms`. Screenshot before/after. Nothing is still bright blue; yellow badges keep navy text.
- [ ] **Step 8: Founder verifies → commit + push**
  `git add package.json src/lib/color-contrast.ts tests/palette.test.mjs src/app/globals.css src/app/manifest.ts src/app/offline/page.tsx src/lib/map.ts src/components/listings/CarDamageDiagram.tsx src/components/listings/wizard/schema.ts`
  `git commit -m "style(theme): navy + logo-yellow palette via the token layer"` (body: why, counts, contrast proof; Co-Authored-By trailer)

### Task 2: Liquid-glass math (framework-free, tested)

**Files:**
- Create: `src/lib/liquid-glass/lens-map.ts`, `src/lib/liquid-glass/tier.ts`, `tests/liquid-glass.test.mjs`

**Interfaces:**
- Produces:
  - `computeLensMap(w: number, h: number, radius: number, bezel: number): Uint8ClampedArray` — RGBA, length `w*h*4`; R/G = 128 ± displacement along the outward edge normal, B = 128, A = 255. Algorithm = the prototype's `lensMap` (rounded-rect signed distance; inside the bezel band `m = 1 - sqrt(1 - t²)`, `t = 1 - d/bezel`; R = 128 − nx·m·127, G = 128 − ny·m·127).
  - `lensMapKey(w: number, h: number, radius: number, bezel: number): string` — `` `${w}x${h}r${radius}b${bezel}` `` after rounding each to an integer.
  - `type GlassTier = 'refract' | 'blur' | 'solid'`
  - `isChromiumEngine(brands: ReadonlyArray<{ brand: string }> | undefined, ua: string): boolean`
  - `pickGlassTier(env: { chromium: boolean; reducedMotion: boolean; reducedTransparency: boolean; saveData: boolean }): GlassTier`

- [ ] **Step 1: Write `tests/liquid-glass.test.mjs`:**
  - `computeLensMap(40, 20, 10, 6)`: length 3200; centre pixel (20,10) is `[128,128,128,255]`; a pixel 1px inside the right edge mid-height has R < 128 and G === 128; one 1px inside the left edge has R > 128; one 1px inside the top edge has G > 128; one 1px inside the bottom edge has G < 128.
  - `lensMapKey(236.4, 60, 30, 26)` === `'236x60r30b26'`; differs from `lensMapKey(300, 60, 30, 26)`.
  - `isChromiumEngine([{brand:'Chromium'},{brand:'Google Chrome'}], '')` true; `isChromiumEngine(undefined, '…Android 12; SM-A125F… Chrome/120… Mobile Safari/537.36')` true; Samsung Internet UA (`SamsungBrowser/23 … Chrome/115`) true; iOS Chrome UA (`… iPhone … CriOS/120 … Safari/604.1`) **false**; iOS Edge (`EdgiOS`) **false**; desktop Safari false; Firefox (`Gecko/20100101 Firefox/121`) false.
  - `pickGlassTier`: chromium & nothing reduced → `'refract'`; non-chromium → `'blur'`; chromium + reducedMotion → `'blur'`; chromium + saveData → `'blur'`; reducedTransparency (any engine) → `'solid'`.
- [ ] **Step 2: Run** `npm test` → FAIL (modules missing).
- [ ] **Step 3: Implement both modules.** Pure TS, no imports, no `enum`/namespace/parameter properties (Node type-stripping must load them).
- [ ] **Step 4: Run** `npm test` → PASS; `npx tsc --noEmit` → exit 0.
- [ ] **Step 5: Commit + push** (logic-only, no UI surface; still after tsc/build green)
  `git add src/lib/liquid-glass/lens-map.ts src/lib/liquid-glass/tier.ts tests/liquid-glass.test.mjs`
  `git commit -m "feat(glass): lens-map, engine and tier logic for liquid glass"`

### Task 3: `<LiquidGlass>` component + dev preview

**Files:**
- Create: `src/components/ui/LiquidGlass.tsx`, `src/lib/liquid-glass/useGlassTier.ts`, `src/app/dev/glass/page.tsx`

**Interfaces:**
- Consumes: Task 2 exports.
- Produces:
  - `useGlassTier(): GlassTier` — `'blur'` during SSR and first render; after mount reads `navigator.userAgentData?.brands`, `navigator.userAgent`, `matchMedia('(prefers-reduced-motion: reduce)')`, `matchMedia('(prefers-reduced-transparency: reduce)')`, `navigator.connection?.saveData`; subscribes to the two media queries.
  - `LiquidGlass(props: { as?: 'div' | 'nav' | 'header' | 'section'; radius?: number /*default 9999 → clamps to h/2*/; bezel?: number /*24*/; strength?: number /*64*/; tint?: string /*'rgba(255,255,255,0.72)' solid tier, '…0.10' refract, '…0.55' blur*/; className?: string; style?: React.CSSProperties; children: React.ReactNode } & Omit<React.HTMLAttributes<HTMLElement>, 'style'>)` — forwards ref.
- Behavior: refract tier measures itself with `ResizeObserver` (debounce 100 ms), builds the map in `requestIdleCallback` (fallback `setTimeout(…, 50)`), converts it to a data URL via an offscreen canvas, and registers one `<filter>` per `lensMapKey` in a single hidden `<svg>` appended to `document.body` (ref-counted; removed when the last user unmounts). Applies `backdrop-filter: url(#lg-<key>) saturate(1.6) brightness(1.06)` inline (inline on purpose: no Tailwind utility on a filter we compute). Blur tier: `backdrop-filter` + `-webkit-backdrop-filter: blur(16px) saturate(1.5)`. Solid tier: no backdrop filter. Specular edge on every tier: `box-shadow: inset 0 1px 0 rgba(255,255,255,.75), inset 0 -1px 0 rgba(255,255,255,.25), inset 0 0 0 1px rgba(255,255,255,.22), 0 10px 28px rgba(15,42,95,.18)`.
- [ ] **Step 1: Dev page** `src/app/dev/glass/page.tsx` — calls `notFound()` when `process.env.NODE_ENV === 'production'`; renders a scrolling column of photos (`/images/*` or listing API images) under: a capsule (236×48), a nav-sized capsule (300×60), and a CSS-`resize: both` box wrapped in `LiquidGlass` (Review Focus #3), plus a label showing the current tier.
- [ ] **Step 2: Implement `useGlassTier` and `LiquidGlass`.**
- [ ] **Step 3: Run** `npm test` → PASS; `npx tsc --noEmit` → 0; `npm run build` → 0 and the build output lists `/dev/glass` (production returns 404 — verify with `npm run start` + `curl -o /dev/null -w "%{http_code}" localhost:3000/dev/glass` → `404`; stop it afterwards).
- [ ] **Step 4: Browser check** `/dev/glass` in the Chromium pane: tier label `refract`, edges visibly bend the photos; resize the sample box → refraction band follows the new edge (no stretching). Emulate `prefers-reduced-motion` → label `blur`. No console errors.
- [ ] **Step 5: Founder verifies → commit + push**
  `git add src/components/ui/LiquidGlass.tsx src/lib/liquid-glass/useGlassTier.ts src/app/dev/glass/page.tsx`
  `git commit -m "feat(glass): LiquidGlass component with tiered fallback + dev preview"`

### Task 4: Bottom nav → floating glass capsule

**Files:**
- Modify: `src/components/layout/BottomNav.tsx`, `src/app/layout.tsx` (`<main>` bottom padding)

**Interfaces:**
- Consumes: `LiquidGlass` (`as="nav"`).
- [ ] **Step 1: Restructure the nav** — outer element stays `md:hidden fixed` but becomes a non-interactive positioning wrapper: `inset-x-3`, `bottom` = `calc(12px + env(safe-area-inset-bottom))`; inside it a `LiquidGlass as="nav"` capsule (height 64, fully rounded, `bezel 26`, `strength 64`). Remove the `border-t`, the `bg-white/70 backdrop-blur` and the street-lamp indicator markup; keep the existing measured-rect positioning, spring curve and `motion-reduce:transition-none`, now moving a **drop**: a 56×44 rounded pill, `LiquidGlass` with `bezel 18`, `strength 40`, tint `rgba(15,42,95,0.10)`, `pointer-events-none`. Active tab text `text-blue-600` (navy via tokens), inactive `text-gray-500`. The center add-listing action: yellow `bg-yellow-400` circle with navy icon. Hidden-route early returns unchanged.
- [ ] **Step 2: Padding** — `<main>` mobile bottom padding becomes `calc(64px + 24px + env(safe-area-inset-bottom))` (arbitrary-value utility), `md:pb-0` unchanged.
- [ ] **Step 3: Run** tests/tsc/build → green.
- [ ] **Step 4: Browser check** 390×844 logged out and logged in: every tab route scrolled to the bottom — last content row fully visible above the capsule (Review Focus #4); drop slides on tab change; labels readable over the brightest homepage photo (Review Focus #2).
- [ ] **Step 5: Performance gate (Review Focus #5)** — Playwright: new page at 390×844, CDP session `Emulation.setCPUThrottlingRate({ rate: 4 })`, open `/`, run in page: `window.scrollBy` 4px per rAF for 3 s while recording rAF deltas; compute p95. Pass: p95 ≤ 33 ms. Record the number in the commit body. If it fails: lower `strength`/remove `saturate` first, then fall back to blur tier on `navigator.hardwareConcurrency <= 4` (add that input to `pickGlassTier` with a test) — report to the founder before choosing.
- [ ] **Step 6: Founder verifies (incl. a real phone) → commit + push**
  `git add src/components/layout/BottomNav.tsx src/app/layout.tsx`
  `git commit -m "feat(nav): floating liquid-glass bottom nav with sliding drop"`

### Task 5: Mobile search → glass capsule

**Files:**
- Modify: `src/components/layout/Header.tsx` (the `{/* Mobile search bar */}` block, and the mobile header's own background on `sm` and below)

- [ ] **Step 1:** On `< sm`, the header wrapper drops its `bg-white/70 backdrop-blur-[20px] border-b` so content can scroll under the capsule (desktop keeps them: apply via `sm:` variants). The search row becomes `LiquidGlass` (height 48, fully rounded, `bezel 22`, `strength 60`) containing: the logo mark at the start, the existing `<input>` (transparent background, `text-[16px]` kept — iOS zoom guard), and the existing search button as a navy round icon button. `searchQuery`/`handleSearch`/Enter behavior untouched.
- [ ] **Step 2:** Run tests/tsc/build → green.
- [ ] **Step 3: Browser check** 390×844 on `/` and `/listings`: photos bend under the capsule while scrolling; typing + Enter and the button both navigate to `/listings?q=…`; placeholder readable over the brightest photo; inner pages still show the solid navy `MobileTopBar` (no glass).
- [ ] **Step 4: Founder verifies → commit + push**
  `git add src/components/layout/Header.tsx`
  `git commit -m "feat(header): liquid-glass mobile search capsule"`

### Task 6: Mobile sheets

**Files:**
- Modify: `src/components/listings/ClusterListingsSheet.tsx`, `src/app/category/[...slug]/page.tsx` (mobile filter panel, `lg:hidden fixed inset-0 … bg-white` ~line 856), `src/app/listings/page.tsx` (same panel ~line 913)

Scope note: the add-listing wizard steps are full pages, not sheets, so they get the palette only — spec item "add-listing steps" is satisfied by Task 1 and recorded here as a deviation for the founder. Wallet-gated modals (doping, membership, top-up) are hidden by `WALLET_ENABLED` and are not touched.

- [ ] **Step 1:** Each sheet's header/handle bar (title + close) becomes a `LiquidGlass` strip (`radius` = sheet top radius, `bezel 18`, `strength 48`) sticky at the top of the panel; the scrolling body stays opaque white. Close/apply buttons and their handlers untouched.
- [ ] **Step 2:** Run tests/tsc/build → green.
- [ ] **Step 3: Browser check** 390×844: open filters on a category page and on `/listings`, open a map cluster sheet; list content scrolls under the glass header and bends; close/apply work; no console errors.
- [ ] **Step 4: Founder verifies → commit + push**
  `git add src/components/listings/ClusterListingsSheet.tsx "src/app/category/[...slug]/page.tsx" src/app/listings/page.tsx`
  `git commit -m "feat(sheets): liquid-glass headers on mobile filter and cluster sheets"`

### Task 7: Listing cards — bigger photos

**Files:**
- Modify: `src/components/listings/ListingCard.tsx` (the `imageLayout` / `shellLayout` values and badge classes)

- [ ] **Step 1:** Grid-variant image area taller (aspect 4:3 → `aspect-[4/3.4]`-class increase, exact value tuned so two cards + glass capsule fit a 390×844 first screen); price `text-blue-600 font-extrabold` (navy); «مميز» / vitrin badge `bg-yellow-400 text-blue-600`; card shadow stays `shadow-pebble`. No glass. List/compact variants unchanged unless they share the class.
- [ ] **Step 2:** Run tests/tsc/build → green.
- [ ] **Step 3: Browser check** `/`, `/listings`, a category page, `/account/favorites` (logged in): no layout overflow at 360px width; text not clipped; images `object-cover` with no distortion.
- [ ] **Step 4: Founder verifies → commit + push**
  `git add src/components/listings/ListingCard.tsx`
  `git commit -m "style(cards): larger listing photos and navy/yellow price + badge"`

---

## Self-review notes

- Spec coverage: A → T1; B → T2+T3; C → T4; D → T5; E → T6 (wizard deviation stated); F → T7; perf check before C ships → T4 Step 5; non-goals (desktop layout, dark mode, staff glass) respected by Global Constraints.
- Names used across tasks: `computeLensMap`, `lensMapKey`, `GlassTier`, `isChromiumEngine`, `pickGlassTier`, `useGlassTier`, `LiquidGlass`, `contrastRatio`, `blendOver` — defined once each (T1–T3).
