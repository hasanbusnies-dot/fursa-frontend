'use client';

import { useEffect, useRef, useState } from 'react';
import { LiquidGlass } from '@/components/ui/LiquidGlass';

// Colorful stripes + a photo: refraction is only visible over contrasty content.
const BANDS = ['#0F2A5F', '#FFCB00', '#E4572E', '#17BEBB', '#76B041', '#FFFFFF', '#101828', '#FF7F11'];

export function GlassPreview() {
  const probe = useRef<HTMLDivElement>(null);
  const [tier, setTier] = useState('…');
  useEffect(() => {
    const t = window.setInterval(() => {
      const el = probe.current?.querySelector('[data-glass-tier]');
      setTier(el?.getAttribute('data-glass-tier') ?? '?');
    }, 300);
    return () => window.clearInterval(t);
  }, []);

  return (
    <div ref={probe} className="relative min-h-[300vh]">
      <div className="space-y-0">
        {Array.from({ length: 24 }, (_, i) => (
          <div key={i} className="h-16 flex items-center px-6 text-2xl font-bold" style={{ background: BANDS[i % BANDS.length], color: i % BANDS.length === 5 ? '#0F2A5F' : '#fff' }}>
            شريط {i + 1} — Forsa liquid glass
          </div>
        ))}
        <img src="/images/beautiful-architecture-building.jpg" alt="" className="w-full" />
      </div>

      <div className="fixed z-[70] inset-x-0 top-4 flex flex-col items-center gap-4 pointer-events-none">
        <LiquidGlass className="flex items-center justify-center text-sm font-bold text-blue-600" style={{ width: 236, height: 48 }} bezel={22} strength={60}>
          tier: {tier}
        </LiquidGlass>
        <LiquidGlass className="pointer-events-auto overflow-auto flex items-center justify-center text-blue-600" radius={24} style={{ width: 200, height: 120, resize: 'both' }}>
          resize me ↘
        </LiquidGlass>
      </div>
      <div className="fixed z-[70] inset-x-3 bottom-4 flex justify-center pointer-events-none">
        <LiquidGlass as="nav" className="w-full max-w-[420px] flex items-center justify-around text-xs font-bold text-blue-600" style={{ height: 60 }} bezel={26} strength={64}>
          <span>الرئيسية</span><span>البحث</span><span>المفضلة</span><span>حسابي</span>
        </LiquidGlass>
      </div>
    </div>
  );
}
