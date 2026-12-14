// Which glass rendering a device gets (spec 2026-12-14 §B "tiered fallback").
// backdrop-filter: url(#svg) refraction only works in Chromium; every engine
// with backdrop-filter gets blur, and reduced-transparency gets a solid tint.
// Plain erasable TypeScript, no imports: tests load it with Node type-stripping.

export type GlassTier = 'refract' | 'blur' | 'solid';

/**
 * True for the Blink engine. iOS browsers (CriOS, EdgiOS, FxiOS…) carry
 * "Chrome"-like tokens but are WebKit underneath, so they are excluded.
 */
export function isChromiumEngine(brands: ReadonlyArray<{ brand: string }> | undefined, ua: string): boolean {
  if (brands && brands.length > 0) return brands.some((b) => b.brand === 'Chromium');
  if (/iPhone|iPad|iPod/.test(ua)) return false;
  return /\b(Chrome|Chromium)\/\d+/.test(ua) && !/Firefox\//.test(ua);
}

/**
 * Phones too weak to re-run a displacement filter every scroll frame: under 4 GB
 * (navigator.deviceMemory buckets 0.25…8) or under 4 cores. Unknown = capable —
 * deviceMemory is Chromium-only, and non-Chromium never refracts anyway.
 */
export function isLowEndDevice(hw: { deviceMemory?: number; hardwareConcurrency?: number }): boolean {
  if (typeof hw.deviceMemory === 'number' && hw.deviceMemory < 4) return true;
  if (typeof hw.hardwareConcurrency === 'number' && hw.hardwareConcurrency < 4) return true;
  return false;
}

export function pickGlassTier(env: {
  chromium: boolean;
  reducedMotion: boolean;
  reducedTransparency: boolean;
  saveData: boolean;
  lowEndDevice: boolean;
}): GlassTier {
  if (env.reducedTransparency) return 'solid';
  if (env.chromium && !env.reducedMotion && !env.saveData && !env.lowEndDevice) return 'refract';
  return 'blur';
}
