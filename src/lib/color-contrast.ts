// WCAG 2.x contrast helpers. Dependency-free on purpose: the palette test loads
// this file directly with Node's type-stripping (no bundler), so keep it to
// plain erasable TypeScript — no imports, enums or namespaces.

function channels(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two opaque #RRGGBB colors (1–21). */
export function contrastRatio(fgHex: string, bgHex: string): number {
  const a = relativeLuminance(fgHex);
  const b = relativeLuminance(bgHex);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** The opaque color you see when `fgHex` at `alpha` sits over `bgHex`. */
export function blendOver(fgHex: string, alpha: number, bgHex: string): string {
  const f = channels(fgHex);
  const b = channels(bgHex);
  return (
    '#' +
    f
      .map((c, i) => Math.round(c * alpha + b[i] * (1 - alpha)).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}
