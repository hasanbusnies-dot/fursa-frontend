// Liquid-glass math + tier selection (spec 2026-12-14-liquid-glass-redesign §B).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeLensMap, lensMapKey } from '../src/lib/liquid-glass/lens-map.ts';
import { isChromiumEngine, pickGlassTier } from '../src/lib/liquid-glass/tier.ts';

const px = (map, w, x, y) => Array.from(map.slice((y * w + x) * 4, (y * w + x) * 4 + 4));

test('lens map: size, neutral centre, outward-normal displacement', () => {
  const w = 40, h = 20;
  // radius 4 (not 10): at 40x20, r=10 is a full capsule whose "flat" side is a
  // single row, so mid-height pixels carry a real vertical normal component.
  const m = computeLensMap(w, h, 4, 6);
  assert.equal(m.length, w * h * 4);
  assert.deepEqual(px(m, w, 20, 10), [128, 128, 128, 255]);
  const right = px(m, w, w - 1, 10);
  assert.ok(right[0] < 128, `right edge R ${right[0]}`);
  assert.equal(right[1], 128);
  assert.ok(px(m, w, 0, 10)[0] > 128, 'left edge R');
  assert.ok(px(m, w, 20, 0)[1] > 128, 'top edge G');
  assert.ok(px(m, w, 20, h - 1)[1] < 128, 'bottom edge G');
  // A capsule (r = h/2) still bends inward at both ends.
  const cap = computeLensMap(w, h, 10, 6);
  assert.ok(px(cap, w, w - 1, 10)[0] < 128 && px(cap, w, 0, 10)[0] > 128, 'capsule ends');
});

test('lens map key rounds and follows size', () => {
  assert.equal(lensMapKey(236.4, 60, 30, 26), '236x60r30b26');
  assert.notEqual(lensMapKey(236.4, 60, 30, 26), lensMapKey(300, 60, 30, 26));
});

const UA = {
  androidChrome: 'Mozilla/5.0 (Linux; Android 12; SM-A125F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  samsung: 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0.0.0 Mobile Safari/537.36',
  iosChrome: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1',
  iosEdge: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) EdgiOS/120.0.2210.126 Version/17.0 Mobile/15E148 Safari/604.1',
  safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
  firefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
};

test('engine detection: Chromium yes, WebKit/Gecko no (incl. iOS Chrome/Edge)', () => {
  assert.equal(isChromiumEngine([{ brand: 'Chromium' }, { brand: 'Google Chrome' }], ''), true);
  assert.equal(isChromiumEngine(undefined, UA.androidChrome), true);
  assert.equal(isChromiumEngine(undefined, UA.samsung), true);
  assert.equal(isChromiumEngine(undefined, UA.iosChrome), false);
  assert.equal(isChromiumEngine(undefined, UA.iosEdge), false);
  assert.equal(isChromiumEngine(undefined, UA.safari), false);
  assert.equal(isChromiumEngine(undefined, UA.firefox), false);
});

test('tier selection', () => {
  const base = { chromium: true, reducedMotion: false, reducedTransparency: false, saveData: false, lowEndDevice: false };
  assert.equal(pickGlassTier(base), 'refract');
  assert.equal(pickGlassTier({ ...base, chromium: false }), 'blur');
  assert.equal(pickGlassTier({ ...base, reducedMotion: true }), 'blur');
  assert.equal(pickGlassTier({ ...base, saveData: true }), 'blur');
  assert.equal(pickGlassTier({ ...base, reducedTransparency: true }), 'solid');
  assert.equal(pickGlassTier({ ...base, chromium: false, reducedTransparency: true }), 'solid');
  // Low-end phones keep the look but skip per-frame displacement (spec anti-goal: jank on 2–4 GB phones).
  assert.equal(pickGlassTier({ ...base, lowEndDevice: true }), 'blur');
});

test('low-end device detection', async () => {
  const { isLowEndDevice } = await import('../src/lib/liquid-glass/tier.ts');
  assert.equal(isLowEndDevice({ deviceMemory: 2, hardwareConcurrency: 8 }), true);
  assert.equal(isLowEndDevice({ deviceMemory: 8, hardwareConcurrency: 2 }), true);
  assert.equal(isLowEndDevice({ deviceMemory: 4, hardwareConcurrency: 8 }), false);
  assert.equal(isLowEndDevice({ deviceMemory: undefined, hardwareConcurrency: 8 }), false);
  assert.equal(isLowEndDevice({}), false);
});
