// Palette contract for the navy + logo-yellow reskin (spec 2026-12-14-liquid-glass-redesign).
// Reads the token layer as text so the test pins what Tailwind actually compiles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contrastRatio, blendOver } from '../src/lib/color-contrast.ts';

const css = readFileSync(new URL('../src/app/globals.css', import.meta.url), 'utf8');
const tokens = {};
for (const m of css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\b/g)) tokens[m[1]] = m[2].toUpperCase();
const t = (name) => {
  assert.ok(tokens[name], `--color-${name} missing`);
  return tokens[name];
};
const STOPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const lum = (hex) => contrastRatio(hex, '#000000');

test('anchor colors', () => {
  assert.equal(t('blue-600'), '#0F2A5F');
  assert.equal(t('orange-500'), '#0F2A5F');
  assert.equal(t('primary'), '#0F2A5F');
  assert.equal(t('yellow-400'), '#FFCB00');
  assert.equal(t('gold'), '#FFCB00');
  assert.equal(t('gray-50'), '#F6F5F1');
});

test('text roles keep WCAG AA (4.5:1)', () => {
  const pairs = [
    ['#FFFFFF', t('blue-600'), 'white on navy'],
    [t('blue-600'), '#FFFFFF', 'navy on white'],
    [t('blue-600'), t('yellow-400'), 'navy on logo yellow'],
    [t('gray-900'), t('gray-50'), 'ink on body bg'],
    [t('blue-600'), blendOver('#FFFFFF', 0.72, '#FFFFFF'), 'navy on glass tint floor'],
  ];
  for (const [fg, bg, label] of pairs) {
    assert.ok(contrastRatio(fg, bg) >= 4.5, `${label}: ${contrastRatio(fg, bg).toFixed(2)}`);
  }
});

test('bottom-nav glass labels stay AA over the darkest backdrop (footer)', () => {
  // Reads the tint and the inactive-label class from BottomNav itself, so the
  // component cannot drift below AA. Worst case: capsule over the gray-900 footer.
  const nav = readFileSync(new URL('../src/components/layout/BottomNav.tsx', import.meta.url), 'utf8');
  const alpha = Number(/as="nav"[\s\S]*?tint="rgba\(255,255,255,([0-9.]+)\)"/.exec(nav)?.[1]);
  const inactive = /\? 'text-blue-600' : 'text-(gray-\d+) /.exec(nav)?.[1];
  const STOCK_GRAY = { 'gray-400': '#9CA3AF', 'gray-500': '#6B7280', 'gray-600': '#4B5563', 'gray-700': '#374151', 'gray-800': '#1F2937' };
  assert.ok(alpha > 0 && STOCK_GRAY[inactive], `parsed tint ${alpha}, inactive ${inactive}`);
  const glass = blendOver('#FFFFFF', alpha, t('gray-900'));
  assert.ok(contrastRatio(t('blue-600'), glass) >= 4.5, 'active (navy)');
  const c = contrastRatio(STOCK_GRAY[inactive], glass);
  assert.ok(c >= 4.5, `inactive ${inactive} ${c.toFixed(2)}`);
});

test('text inside every glass surface stays AA over dark content', () => {
  // Every LiquidGlass block with the 0.72 tint: gray text must be gray-700 or darker
  // (gray-600 measures ~4.0:1 and gray-500 ~2.4:1 over a black photo through the glass).
  const files = ['src/components/layout/BottomNav.tsx', 'src/components/layout/Header.tsx', 'src/components/listings/ClusterListingsSheet.tsx'];
  for (const f of files) {
    const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
    const blocks = [...src.matchAll(/<LiquidGlass[\s\S]*?<\/LiquidGlass>/g)].map((m) => m[0]);
    assert.ok(blocks.length > 0, `${f}: no LiquidGlass block`);
    for (const b of blocks) {
      for (const m of b.matchAll(/(?<![\w:-])(?:placeholder:)?text-gray-(\d00)\b/g)) {
        assert.ok(Number(m[1]) >= 700, `${f}: ${m[0]} inside glass`);
      }
    }
  }
});

test('chips/tints keep 3:1', () => {
  assert.ok(contrastRatio(t('blue-600'), t('blue-50')) >= 3);
});

test('navy ramps are complete and monotonic', () => {
  for (const scale of ['blue', 'orange']) {
    const l = STOPS.map((s) => lum(t(`${scale}-${s}`)));
    for (let i = 1; i < l.length; i++) assert.ok(l[i] < l[i - 1], `${scale}-${STOPS[i]} not darker than ${STOPS[i - 1]}`);
  }
});

test('contrast helpers', () => {
  assert.equal(contrastRatio('#FFFFFF', '#000000').toFixed(0), '21');
  assert.equal(contrastRatio('#777777', '#777777'), 1);
  assert.equal(blendOver('#000000', 0.5, '#FFFFFF'), '#808080');
});
