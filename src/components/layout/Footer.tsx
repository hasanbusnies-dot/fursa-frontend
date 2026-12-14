'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

// Category hrefs are CATALOG ROOT SLUGS under /category/<slug> — singular, one
// segment. They were pointing at /categories/<slug> (plural), a route that has
// never existed, and two of the slugs were invented rather than taken from the
// catalog ('electronics' → electronic-devices, 'jobs' → job-listings). Slugs are
// a backend contract: verify against GET /catalog/categories before adding a row.
const FOOTER_LINKS = {
  'الفئات': [
    { label: 'عقارات',      href: '/category/real-estate' },
    { label: 'مركبات',      href: '/category/vehicles' },
    { label: 'إلكترونيات',  href: '/category/electronic-devices' },
    { label: 'وظائف',       href: '/category/job-listings' },
    { label: 'خدمات',       href: '/category/services' },
  ],
  // All five now resolve to static pages under src/app/<route>/page.tsx.
  // /terms and /privacy are also linked from the signup form's consent line, so
  // they must never 404 again — a user agrees to them at registration.
  'المساعدة': [
    { label: 'من نحن',           href: '/about' },
    { label: 'اتصل بنا',         href: '/contact' },
    { label: 'نصائح السلامة',    href: '/safety' },
    { label: 'سياسة الخصوصية',  href: '/privacy' },
    { label: 'شروط الخدمة',     href: '/terms' },
  ],
  'حسابي': [
    { label: 'إعلاناتي', href: '/account/listings' },
    { label: 'المفضلة',  href: '/account/favorites' },
    { label: 'الرسائل',  href: '/account/messages' },
    { label: 'الإعدادات', href: '/account/settings' },
  ],
};

export function Footer() {
  const pathname = usePathname();
  if (pathname.startsWith('/agent')) return null; // staff tool — no consumer chrome
  if (pathname.startsWith('/accounting')) return null; // staff tool — no consumer chrome
  if (pathname.startsWith('/staff')) return null; // staff portal — no consumer chrome

  return (
    <footer
      // Mobile: the floating BottomNav capsule (64px + 12px lift) sits over the
      // viewport bottom, so the page's LAST row — this footer's copyright line —
      // needs clearance for it plus the home indicator.
      className="bg-gray-900 text-gray-400 pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-0"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-20 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">

          {/* Brand column */}
          <div className="text-right">
            <Link href="/" className="text-2xl font-black text-white tracking-tight">
              fursago
            </Link>
            <p className="mt-3 text-sm leading-relaxed">
              منصة الإعلانات المبوبة الرائدة في سوريا. بيع، اشترِ، واكتشف الفرص القريبة منك.
            </p>
          </div>

          {/* Link columns */}
          {Object.entries(FOOTER_LINKS).map(([heading, links]) => (
            <div key={heading} className="text-right">
              <h4 className="text-xs font-semibold text-white uppercase tracking-widest mb-4">
                {heading}
              </h4>
              <ul className="space-y-2.5">
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <Link
                      href={href}
                      className="text-sm hover:text-white transition-colors"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <span>fursago. جميع الحقوق محفوظة {new Date().getFullYear()} ©</span>
          <span className="text-gray-600">صُنع بحب ❤ من أجل سوريا</span>
        </div>
      </div>
    </footer>
  );
}
