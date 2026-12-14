'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, PlusCircle, Star, User, LogIn, Lock } from 'lucide-react';
import { useAuthStore } from '@/store/auth.store';
import { useStoreGate } from '@/store/store-gate.store';
import { cn } from '@/lib/utils';
import { LiquidGlass } from '@/components/ui/LiquidGlass';

interface NavItem {
  href: string;
  /**
   * Route SECTION this tab owns — path prefixes, not one exact pathname. A tab
   * is active when the pathname equals a prefix or sits under it, so the tab
   * (and the sliding indicator) stays lit across a whole section instead of
   * only on its landing page. Longest matching prefix wins, so the favorites
   * tab's '/account/favorites' beats the account tab's '/account'.
   * '/' can only ever match exactly — every path starts with it.
   */
  section: string[];
  label: string;
  Icon: React.ElementType;
}

/** Length of the longest prefix in `section` that covers `pathname`; -1 = no match. */
function sectionMatchLength(pathname: string, section: string[]): number {
  return section.reduce((best, prefix) => {
    const hit = pathname === prefix || pathname.startsWith(prefix + '/');
    return hit && prefix.length > best ? prefix.length : best;
  }, -1);
}

// Routes that deliberately light NO tab: the add-ad flow belongs to the elevated
// centre FAB, which is not a tab the indicator can land on (see below). Parking
// the lamp under «البحث» while you're filling in a new ad would just be wrong.
const NO_TAB_PREFIXES = ['/listings/create', '/listings/edit'];

// Logged out, the auth-gated tabs go straight to login carrying their return path
// (LoginForm honors ?redirect=), instead of landing on a guarded page just to be
// bounced back off its guard.
const ACCOUNT_HREF = '/account';
const FAVORITES_HREF = '/account/favorites';
const loginHref = (returnTo: string) => `/login?redirect=${encodeURIComponent(returnTo)}`;

// Sliding glass drop size (px) — fixed so only translateX ever animates
// (compositor-only; no width animation, no scaleX corner distortion).
const INDICATOR_W = 56;
const INDICATOR_H = 44;
// Capsule height (px). Pixels, not h-16: the root font-size dial rescales rem.
const NAV_H = 64;

export function BottomNav() {
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const storeGate = useStoreGate();

  // ── Sliding active-tab indicator (measured refs, physical coords) ──
  // getBoundingClientRect + physical left/translateX make RTL correct by
  // construction — the slide direction emerges from where tabs physically are,
  // never from index math (same principle as banning scrollLeft in the gallery).
  const navRef       = useRef<HTMLElement>(null);
  const tabRefs      = useRef<(HTMLAnchorElement | null)[]>([]);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const firstPaint   = useRef(true);

  const navItems: NavItem[] = [
    { href: '/', section: ['/'], label: 'الرئيسية', Icon: Home },
    // Search owns every browse surface, not just its own landing page: the
    // catalog tree (/category/…), listing detail, the vitrin and compare are
    // all places you arrive at BY searching.
    {
      href:    '/listings',
      section: ['/listings', '/category', '/vitrin', '/compare'],
      label:   'البحث',
      Icon:    Search,
    },
    // Favorites keeps its label/icon when logged out — it still advertises where
    // login lands you, and a second «دخول» tab would just be confusing. Its
    // section stays the real destination so only the account tab lights on /login.
    {
      href:    isAuthenticated ? FAVORITES_HREF : loginHref(FAVORITES_HREF),
      section: [FAVORITES_HREF, '/account/favorite-sellers'],
      label:   'المفضلة',
      Icon:    Star,
    },
    isAuthenticated
      ? {
          href:    ACCOUNT_HREF,
          section: [ACCOUNT_HREF, '/messages'],
          label:   'الحساب',
          Icon:    User,
        }
      : {
          href:    loginHref(ACCOUNT_HREF),
          section: ['/login', '/register', ACCOUNT_HREF, '/messages'],
          label:   'دخول',
          Icon:    LogIn,
        },
  ];

  // Longest-prefix wins, so nested sections resolve to the deeper tab.
  const activeIndex = NO_TAB_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + '/'),
  )
    ? -1
    : navItems.reduce(
        (best, it, i) => {
          const len = sectionMatchLength(pathname, it.section);
          return len > best.len ? { i, len } : best;
        },
        { i: -1, len: -1 },
      ).i;

  // Position the indicator under the active tab; hide it when no tab owns the
  // route (the add-ad flow) — a parked indicator lies.
  const position = () => {
    const nav = navRef.current, ind = indicatorRef.current;
    if (!nav || !ind) return;
    const tab = activeIndex === -1 ? null : tabRefs.current[activeIndex];
    if (!tab) { ind.style.opacity = '0'; return; }
    const navRect = nav.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();
    const x = tabRect.left - navRect.left + (tabRect.width - INDICATOR_W) / 2;
    if (firstPaint.current) {
      // First paint: place it silently — suppress the transition, apply, flush,
      // restore. No fly-in from x=0; opacity starts 0 in the markup (no
      // hydration flash) and fades in here.
      ind.style.transition = 'none';
      ind.style.transform = `translateX(${x}px)`;
      void ind.offsetWidth; // force reflow so the jump isn't animated
      ind.style.transition = '';
      firstPaint.current = false;
    } else {
      ind.style.transform = `translateX(${x}px)`;
    }
    ind.style.opacity = '1';
  };
  const positionRef = useRef(position);
  positionRef.current = position;

  // Before paint on every route/auth change — the glide (or first placement).
  useLayoutEffect(() => { positionRef.current(); }, [pathname, isAuthenticated]);

  // Rotation/resize + the Tajawal font-swap reflow (label widths shift tab
  // centers). Observing nav + each tab covers both; no window listeners.
  // Re-created on auth flip because the 4th tab remounts («الحساب» ↔ «دخول»).
  useEffect(() => {
    const ro = new ResizeObserver(() => positionRef.current());
    if (navRef.current) ro.observe(navRef.current);
    tabRefs.current.forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [isAuthenticated]);

  if (pathname.startsWith('/m/')) return null;
  if (pathname.startsWith('/agent')) return null; // staff tool — uses its own in-panel tab bar
  if (pathname.startsWith('/accounting')) return null; // staff tool — no consumer chrome
  if (pathname.startsWith('/staff')) return null; // staff portal — no consumer chrome

  return (
    // Floating liquid-glass capsule (spec 2026-12-14 §C): inset from the screen
    // edges and lifted over the home indicator. The wrapper only positions — it
    // is pointer-events-none so the strip of page beside/below the capsule stays
    // tappable; the capsule re-enables pointer events.
    <div
      className="block md:hidden fixed inset-x-3 z-50 pointer-events-none"
      style={{ bottom: 'calc(12px + env(safe-area-inset-bottom))' }}
    >
    <LiquidGlass
      as="nav"
      ref={navRef}
      bezel={26}
      strength={64}
      frost={3}
      tint="rgba(255,255,255,0.72)"
      className="pointer-events-auto"
      style={{ height: NAV_H }}
    >

      {/* Sliding active-tab indicator — a small glass drop under the active tab.
          Deliberately NOT a <LiquidGlass>: as a child of the nav (whose
          backdrop-filter makes it a backdrop root) its backdrop would only be
          the nav's own flat tint, so a displacement filter would bend nothing
          while still re-running on every frame of the slide. Tint + the same
          specular edge gives the glass look for free.
          It is the single moving object (translateX + opacity, positioned
          imperatively from measured rects); opacity-0 in SSR markup, position()
          fades it in after placing it. Springy overshoot curve; jumps instantly
          under prefers-reduced-motion. pointer-events-none is load-bearing: the
          drop overlays the active tab and must never eat its taps. */}
      <span
        ref={indicatorRef}
        aria-hidden
        className="absolute left-0 rounded-full bg-blue-600/10 shadow-[inset_0_1px_0_rgba(255,255,255,.75),inset_0_-1px_0_rgba(255,255,255,.25),inset_0_0_0_1px_rgba(255,255,255,.22),0_4px_12px_rgba(15,42,95,.12)] opacity-0 will-change-transform pointer-events-none transition-[transform,opacity] duration-[260ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none"
        style={{ top: (NAV_H - INDICATOR_H) / 2, width: INDICATOR_W, height: INDICATOR_H }}
      />

      <div className="relative flex items-center justify-around h-full px-1">

        {/* Regular tabs — first two */}
        {navItems.slice(0, 2).map(({ href, label, Icon }, i) => (
          <Link
            key={href}
            href={href}
            ref={(el) => { tabRefs.current[i] = el; }}
            className={cn(
              'flex flex-col items-center gap-0.5 py-2 px-3 rounded-xl transition-colors',
              i === activeIndex ? 'text-blue-600' : 'text-gray-700 hover:text-gray-900',
            )}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium whitespace-nowrap">{label}</span>
          </Link>
        ))}

        {/* Add Ad — elevated center button. NOT in tabRefs — the indicator never
            lands here, it only glides behind. `relative` keeps this painting above
            the (positioned) indicator as it passes.
            Inert + grey for a business awaiting approval (the route enforces it). */}
        {storeGate.locked ? (
          <span
            aria-disabled
            title="قيد المراجعة — يُفتح بعد اعتماد حسابك"
            className="relative flex flex-col items-center gap-1 -mt-7 cursor-not-allowed select-none"
          >
            <div className="w-14 h-14 rounded-full bg-gray-200 flex items-center justify-center">
              <Lock className="w-6 h-6 text-gray-700" />
            </div>
            <span className="text-[10px] font-semibold text-gray-700">قيد المراجعة</span>
          </span>
        ) : (
          <Link
            href="/listings/create"
            prefetch={false}
            className="relative flex flex-col items-center gap-1 -mt-7"
          >
            {/* Logo yellow with a navy icon — the one yellow CTA in the chrome. */}
            <div className="w-14 h-14 rounded-full bg-yellow-400 ring-4 ring-white/70 shadow-[0_6px_16px] shadow-blue-600/30 flex items-center justify-center transition-transform active:scale-95">
              <PlusCircle className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-[10px] font-bold text-blue-600">أضف إعلان</span>
          </Link>
        )}

        {/* Regular tabs — last two */}
        {navItems.slice(2).map(({ href, label, Icon }, i) => (
          <Link
            key={href}
            href={href}
            ref={(el) => { tabRefs.current[i + 2] = el; }}
            className={cn(
              'flex flex-col items-center gap-0.5 py-2 px-3 rounded-xl transition-colors',
              i + 2 === activeIndex ? 'text-blue-600' : 'text-gray-700 hover:text-gray-900',
            )}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium whitespace-nowrap">{label}</span>
          </Link>
        ))}

      </div>
    </LiquidGlass>
    </div>
  );
}
