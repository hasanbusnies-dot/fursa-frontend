// Displacement map for a liquid-glass "lens" (spec 2026-12-14 §B).
//
// The surface is a rounded rectangle. Inside a band of `bezel` px along its edge
// the glass curves like a circular bezel, so the backdrop is pulled inward
// strongly at the rim and not at all in the flat middle. The map encodes that
// pull for feDisplacementMap: R = x shift, G = y shift, 128 = no shift.
//
// Plain erasable TypeScript, no imports: tests load it with Node type-stripping.

/** Cache/filter key for one surface geometry. Equal keys can share one filter. */
export function lensMapKey(w: number, h: number, radius: number, bezel: number): string {
  return `${Math.round(w)}x${Math.round(h)}r${Math.round(radius)}b${Math.round(bezel)}`;
}

/**
 * RGBA pixels (length w*h*4) for feImage → feDisplacementMap.
 * Signed distance to a rounded rect; inside the bezel band the displacement is
 * m = 1 - sqrt(1 - t²), t = 1 - d/bezel (d = depth from the edge), applied
 * against the outward edge normal so the rim magnifies inward.
 */
export function computeLensMap(w: number, h: number, radius: number, bezel: number): Uint8ClampedArray {
  const W = Math.max(1, Math.round(w));
  const H = Math.max(1, Math.round(h));
  const half = Math.min(W, H) / 2;
  const r = Math.max(0, Math.min(radius, half));
  const band = Math.max(1, Math.min(bezel, half));
  const hx = W / 2 - r;
  const hy = H / 2 - r;
  const out = new Uint8ClampedArray(W * H * 4);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const px = x + 0.5 - W / 2;
      const py = y + 0.5 - H / 2;
      const qx = Math.abs(px) - hx;
      const qy = Math.abs(py) - hy;
      let nx: number;
      let ny: number;
      let outside: number;
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy);
        nx = qx / len;
        ny = qy / len;
        outside = len;
      } else if (qx > qy) {
        nx = 1;
        ny = 0;
        outside = Math.max(qx, 0);
      } else {
        nx = 0;
        ny = 1;
        outside = Math.max(qy, 0);
      }
      const sdf = outside + Math.min(Math.max(qx, qy), 0) - r;
      const depth = -sdf;
      let dx = 0;
      let dy = 0;
      if (depth > 0 && depth < band) {
        const t = 1 - depth / band;
        const m = 1 - Math.sqrt(1 - t * t);
        dx = Math.sign(px) * nx * m;
        dy = Math.sign(py) * ny * m;
      }
      const i = (y * W + x) * 4;
      out[i] = Math.round(128 - dx * 127);
      out[i + 1] = Math.round(128 - dy * 127);
      out[i + 2] = 128;
      out[i + 3] = 255;
    }
  }
  return out;
}
