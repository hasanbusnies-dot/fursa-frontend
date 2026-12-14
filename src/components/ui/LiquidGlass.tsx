'use client';

// Liquid glass surface (spec docs/superpowers/specs/2026-12-14-liquid-glass-redesign-design.md §B).
//
// Real refraction, not frost: in Chromium the backdrop is run through an SVG
// feDisplacementMap whose map is built for THIS element's size (a rounded-rect
// lens with a curved bezel), so what scrolls under the rim bends like a lens.
// Other engines get blur, reduced-transparency gets a near-opaque tint — the
// tier only changes the paint, never behavior.
//
// Styles that drive the filter are INLINE on purpose: they are computed per
// element, and a Tailwind utility could not express url(#per-size-filter).

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';
import { computeLensMap, lensMapKey } from '@/lib/liquid-glass/lens-map';
import { useGlassTier } from '@/lib/liquid-glass/useGlassTier';
import { cn } from '@/lib/utils';

type GlassTag = 'div' | 'nav' | 'header' | 'section';

export type LiquidGlassProps = {
  as?: GlassTag;
  /** Corner radius in px; 9999 (default) = fully rounded (clamped to half the short side). */
  radius?: number;
  /** Width of the curved refraction band along the edge, px. */
  bezel?: number;
  /** Displacement scale — how far the rim bends the backdrop. */
  strength?: number;
  /** Surface tint for the refract and blur tiers. */
  tint?: string;
  /** Light frost (px of blur) layered AFTER the refraction, refract tier only.
   *  Keeps labels legible over text-heavy content while the rim still bends —
   *  the lens stays a lens, not a frosted pane (blur tier is 16px). */
  frost?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
} & Omit<HTMLAttributes<HTMLElement>, 'style' | 'children'>;

const SPECULAR =
  'inset 0 1px 0 rgba(255,255,255,.75), inset 0 -1px 0 rgba(255,255,255,.25), inset 0 0 0 1px rgba(255,255,255,.22), 0 10px 28px rgba(15,42,95,.18)';
const BLUR = 'blur(16px) saturate(1.5)';
const DEFAULT_TINT = { refract: 'rgba(255,255,255,0.16)', blur: 'rgba(255,255,255,0.55)', solid: 'rgba(255,255,255,0.92)' };

// ── Shared filter registry: one hidden <svg>, one <filter> per geometry ──────

const SVG_NS = 'http://www.w3.org/2000/svg';
const registry = new Map<string, { count: number; el: SVGFilterElement }>();
let host: SVGSVGElement | null = null;

function filterHost(): SVGSVGElement {
  if (host && host.isConnected) return host;
  host = document.createElementNS(SVG_NS, 'svg');
  host.setAttribute('aria-hidden', 'true');
  host.setAttribute('width', '0');
  host.setAttribute('height', '0');
  host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  document.body.appendChild(host);
  return host;
}

function mapDataUrl(w: number, h: number, radius: number, bezel: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(w, h);
  img.data.set(computeLensMap(w, h, radius, bezel));
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL();
}

function acquireFilter(id: string, w: number, h: number, radius: number, bezel: number, strength: number): boolean {
  const hit = registry.get(id);
  if (hit) {
    hit.count++;
    return true;
  }
  const url = mapDataUrl(w, h, radius, bezel);
  if (!url) return false;
  const filter = document.createElementNS(SVG_NS, 'filter');
  filter.setAttribute('id', id);
  filter.setAttribute('filterUnits', 'userSpaceOnUse');
  filter.setAttribute('x', '0');
  filter.setAttribute('y', '0');
  filter.setAttribute('width', String(w));
  filter.setAttribute('height', String(h));
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const image = document.createElementNS(SVG_NS, 'feImage');
  image.setAttribute('href', url);
  image.setAttribute('x', '0');
  image.setAttribute('y', '0');
  image.setAttribute('width', String(w));
  image.setAttribute('height', String(h));
  image.setAttribute('preserveAspectRatio', 'none');
  image.setAttribute('result', 'map');
  const disp = document.createElementNS(SVG_NS, 'feDisplacementMap');
  disp.setAttribute('in', 'SourceGraphic');
  disp.setAttribute('in2', 'map');
  disp.setAttribute('scale', String(strength));
  disp.setAttribute('xChannelSelector', 'R');
  disp.setAttribute('yChannelSelector', 'G');
  filter.append(image, disp);
  filterHost().appendChild(filter);
  registry.set(id, { count: 1, el: filter });
  return true;
}

function releaseFilter(id: string) {
  const hit = registry.get(id);
  if (!hit) return;
  if (--hit.count > 0) return;
  hit.el.remove();
  registry.delete(id);
  if (registry.size === 0 && host) {
    host.remove();
    host = null;
  }
}

const idle = (fn: () => void): (() => void) => {
  if (typeof window.requestIdleCallback === 'function') {
    const h = window.requestIdleCallback(fn, { timeout: 200 });
    return () => window.cancelIdleCallback(h);
  }
  const t = window.setTimeout(fn, 50);
  return () => window.clearTimeout(t);
};

// ── Component ────────────────────────────────────────────────────────────────

export function LiquidGlass({
  as: Tag = 'div',
  radius = 9999,
  bezel = 24,
  strength = 64,
  tint,
  frost = 0,
  className,
  style,
  children,
  ref,
  ...rest
}: LiquidGlassProps) {
  const tier = useGlassTier();
  const elRef = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [filterId, setFilterId] = useState<string | null>(null);
  // The filter this surface currently holds a registry reference on. Kept until
  // its replacement exists, so a rebuild never drops the surface back to blur.
  const heldRef = useRef<string | null>(null);

  const setRefs = useCallback(
    (el: HTMLElement | null) => {
      elRef.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) (ref as { current: HTMLElement | null }).current = el;
    },
    [ref],
  );

  // Measure (refract tier only): ResizeObserver, debounced so a rotation or a
  // drawer animation rebuilds the map once, at the final size.
  useEffect(() => {
    const el = elRef.current;
    if (tier !== 'refract' || !el) return;
    // Same-size reads keep the old object: ResizeObserver always fires once right
    // after observe(), and a fresh object would rebuild an identical map.
    const read = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      setSize((p) => (p && p.w === w && p.h === h ? p : { w, h }));
    };
    read();
    let t = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(t);
      t = window.setTimeout(read, 100);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, [tier]);

  // Build (or share) the filter for the current geometry, off the critical path.
  // Swap-then-release: the new filter is acquired before the old one is let go.
  useEffect(() => {
    if (tier !== 'refract') {
      if (heldRef.current) releaseFilter(heldRef.current);
      heldRef.current = null;
      setFilterId(null);
      return;
    }
    if (!size || size.w < 4 || size.h < 4) return;
    const r = Math.min(radius, size.w / 2, size.h / 2);
    const id = `lg-${lensMapKey(size.w, size.h, r, bezel)}s${Math.round(strength)}`;
    if (id === heldRef.current) return;
    return idle(() => {
      if (!acquireFilter(id, size.w, size.h, r, bezel, strength)) return;
      const prev = heldRef.current;
      heldRef.current = id;
      setFilterId(id);
      if (prev) releaseFilter(prev);
    });
  }, [tier, size, radius, bezel, strength]);

  // Unmount: give back whatever this surface still holds.
  useEffect(
    () => () => {
      if (heldRef.current) releaseFilter(heldRef.current);
      heldRef.current = null;
    },
    [],
  );

  // Until the map exists the refract tier paints as blur, so there is no flash.
  const refracting = tier === 'refract' && filterId !== null;
  const backdrop =
    tier === 'solid'
      ? undefined
      : refracting
        ? `url(#${filterId})${frost > 0 ? ` blur(${frost}px)` : ''} saturate(1.6) brightness(1.06)`
        : BLUR;
  const background = tier === 'solid' ? DEFAULT_TINT.solid : (tint ?? DEFAULT_TINT[tier]);

  return (
    <Tag
      ref={setRefs}
      data-glass-tier={refracting ? 'refract' : tier === 'refract' ? 'blur' : tier}
      className={cn('relative', className)}
      style={{
        borderRadius: radius,
        background,
        backdropFilter: backdrop,
        // Safari only understands the prefixed form; it never gets url() here.
        WebkitBackdropFilter: refracting ? undefined : backdrop,
        boxShadow: SPECULAR,
        ...style,
      }}
      {...rest}
    >
      {children}
    </Tag>
  );
}
