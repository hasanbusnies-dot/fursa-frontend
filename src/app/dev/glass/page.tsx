import { notFound } from 'next/navigation';
import { GlassPreview } from './GlassPreview';

// Dev-only preview for <LiquidGlass> (spec 2026-12-14 §B). Never linked from the
// app; a production build 404s it.
export default function DevGlassPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <GlassPreview />;
}
