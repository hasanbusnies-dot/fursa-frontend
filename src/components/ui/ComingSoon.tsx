import Link from 'next/link';
import { Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * «قريباً» — the honest replacement for a surface that exists in the code but is
 * switched off (see lib/features.ts). Server-safe on purpose: it must render on
 * static routes like /vitrin without dragging them into a client bundle.
 *
 * Visual sibling of StoreGateBlock — a user who hits a switched-off surface should
 * get the same calm card they get for a pending store, not an error or a 404.
 */
export function ComingSoon({
  title = 'قريباً',
  note,
  backHref = '/account',
  backLabel = 'العودة إلى حسابي',
  className,
}: {
  title?: string;
  note?: string;
  backHref?: string;
  backLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn('rounded-card bg-white shadow-pebble p-6 sm:p-10', className)}>
      <div className="max-w-md mx-auto text-center">
        <div className="w-14 h-14 rounded-full bg-orange-50 flex items-center justify-center mx-auto mb-4">
          <Clock className="w-7 h-7 text-orange-400" />
        </div>
        <h1 className="text-lg font-bold text-gray-900">{title}</h1>
        {note && <p className="text-sm text-gray-500 mt-2 leading-relaxed">{note}</p>}
        <div className="mt-6">
          <Link
            href={backHref}
            className="inline-block px-5 py-2.5 rounded-xl bg-orange-500 text-white text-sm font-bold hover:bg-orange-600 transition-colors"
          >
            {backLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
