'use client';

import { useEffect, useState } from 'react';
import { isChromiumEngine, isLowEndDevice, pickGlassTier, type GlassTier } from './tier';

type UAData = { brands?: ReadonlyArray<{ brand: string }> };
type NetInfo = { saveData?: boolean };

const RM = '(prefers-reduced-motion: reduce)';
const RT = '(prefers-reduced-transparency: reduce)';

function detect(): GlassTier {
  const nav = navigator as Navigator & { userAgentData?: UAData; connection?: NetInfo; deviceMemory?: number };
  return pickGlassTier({
    chromium: isChromiumEngine(nav.userAgentData?.brands, nav.userAgent),
    reducedMotion: window.matchMedia(RM).matches,
    reducedTransparency: window.matchMedia(RT).matches,
    saveData: nav.connection?.saveData === true,
    lowEndDevice: isLowEndDevice({ deviceMemory: nav.deviceMemory, hardwareConcurrency: nav.hardwareConcurrency }),
  });
}

/**
 * The glass tier for this device. 'blur' during SSR and the first client render
 * so server and client markup agree (blur is what every engine can paint);
 * upgrades after mount and follows changes to the two accessibility queries.
 */
export function useGlassTier(): GlassTier {
  const [tier, setTier] = useState<GlassTier>('blur');
  useEffect(() => {
    const update = () => setTier(detect());
    update();
    const queries = [window.matchMedia(RM), window.matchMedia(RT)];
    queries.forEach((q) => q.addEventListener('change', update));
    return () => queries.forEach((q) => q.removeEventListener('change', update));
  }, []);
  return tier;
}
