import type { Metadata } from 'next';
import { StaticPage, Section, List } from '@/components/static/StaticPage';
import { WALLET_ENABLED } from '@/lib/features';

export const metadata: Metadata = {
  title: 'سياسة الخصوصية',
  description: 'كيف تجمع منصة فرصة بياناتك وتستخدمها وتحميها.',
};

// LIVE POLICY — the draft banner was removed once the founder confirmed legal review.
// Written from what the app demonstrably does today: individual + corporate
// accounts, corporate signup creating a PENDING store reviewed by an admin,
// listings with images, governorate/district/neighbourhood + an OPTIONAL map pin,
// a wallet topped up by manual Sham-Cash transfer with an uploaded receipt,
// image storage on Supabase, a field-agent network, and web-push subscriptions.
//
// WALLET_ENABLED (lib/features.ts): while the wallet is switched off, the subsection
// describing it («د) المحفظة والمدفوعات», which names Sham Cash) is not rendered and
// the following subsection takes its letter — a privacy policy that documents wallet
// data is itself a wallet claim to a store reviewer, and it would also be describing
// collection the app is not doing.
//
// This is now a published commitment to users, not a sketch: if a practice below
// stops being true, update BOTH this page and the code in the same change.

export default function PrivacyPage() {
  return (
    <StaticPage
      title="سياسة الخصوصية"
      intro="توضّح هذه السياسة ما نجمعه من بيانات، ولماذا، وكيف نتعامل معه."
      updated="تموز 2026"
    >
      <Section title="1. مقدمة">
        <p>
          تشرح هذه السياسة كيفية جمع منصة «فرصة» لمعلوماتك الشخصية واستخدامها ومشاركتها
          عند استخدامك للموقع والتطبيق. باستخدامك المنصة فإنك توافق على الممارسات الموضحة
          هنا.
        </p>
      </Section>

      <Section title="2. المعلومات التي نجمعها">
        <p className="font-semibold text-gray-800">أ) معلومات الحساب</p>
        <List
          items={[
            'للحسابات الفردية: الاسم الأول والأخير، رقم الهاتف، والبريد الإلكتروني.',
            'للحسابات التجارية: اسم النشاط ونوعه، والرقم الضريبي أو تصريح الإعفاء منه، ورقم السجل التجاري والعنوان والموقع الإلكتروني إن قدّمتها.',
            'كلمة المرور تُخزَّن مشفّرة (hashed) ولا يمكن لأحد — بما في ذلك فريقنا — الاطلاع عليها.',
            'بيانات اختيارية في ملفك الشخصي: الصورة الشخصية أو شعار المتجر، الجنس، تاريخ الميلاد، ونبذة تعريفية.',
          ]}
        />

        <p className="font-semibold text-gray-800 pt-2">ب) بيانات الإعلانات</p>
        <List
          items={[
            'عنوان الإعلان ووصفه وسعره وفئته ومواصفاته التفصيلية.',
            'الصور التي ترفعها. تُخزَّن لدى مزوّد خدمة التخزين السحابي الذي نستخدمه (Supabase).',
            'بيانات إضافية بحسب الفئة — مثل تقرير أضرار المركبة ومواصفاتها الفنية في إعلانات السيارات.',
          ]}
        />

        <p className="font-semibold text-gray-800 pt-2">ج) بيانات الموقع الجغرافي</p>
        <List
          items={[
            'المحافظة والمنطقة والحي التي تختارها عند نشر الإعلان.',
            'نقطة على الخريطة (إحداثيات) — اختيارية تماماً. يمكنك نشر إعلانك دون تحديدها، أو إخفاء الخريطة كلياً.',
            'لا نتتبّع موقعك في الخلفية ولا نجمع إحداثياتك إلا إذا حدّدتها بنفسك على الخريطة.',
          ]}
        />

        {WALLET_ENABLED && (
          <>
            <p className="font-semibold text-gray-800 pt-2">د) المحفظة والمدفوعات</p>
            <List
              items={[
                'رصيد محفظتك وسجل عملياتها داخل المنصة.',
                'بيانات طلبات الشحن اليدوي عبر شام كاش: المبلغ والعملة ومرجع التحويل وصورة الإيصال التي ترفعها للتحقق.',
                'سجل مدفوعات اشتراكات المتاجر وخدمات التعزيز.',
                'لا نخزّن أرقام بطاقات مصرفية — عمليات الشحن تتم يدوياً بالتحقق من التحويل.',
              ]}
            />
          </>
        )}

        {/* Takes the wallet subsection's letter when that one is not rendered, so the
            list never reads د → و with a hole in it. */}
        <p className="font-semibold text-gray-800 pt-2">{WALLET_ENABLED ? 'هـ' : 'د'}) بيانات تقنية</p>
        <List
          items={[
            'عنوان IP ونوع الجهاز والمتصفح، وسجلات تسجيل الدخول والجلسات النشطة (لتتمكن من مراجعتها وإنهائها).',
            'اشتراك الإشعارات الفورية إن فعّلتها، ويمكنك إيقافه في أي وقت.',
          ]}
        />
      </Section>

      <Section title="3. كيف نستخدم معلوماتك">
        <List
          items={[
            'إنشاء حسابك وتشغيله والتحقق من هويتك عند الدخول.',
            'عرض إعلاناتك للمشترين وتمكينهم من التواصل معك.',
            'مراجعة حسابات الأعمال والمتاجر قبل تفعيلها، ومراجعة الإعلانات المخالفة.',
            ...(WALLET_ENABLED
              ? ['تشغيل المحفظة والاشتراكات وخدمات التعزيز، والتحقق من عمليات الشحن.']
              : []),
            'إرسال إشعارات متعلقة بحسابك وإعلاناتك ورسائلك.',
            'تحسين المنصة، ومنع الاحتيال وإساءة الاستخدام.',
          ]}
        />
      </Section>

      <Section title="4. ما يظهر للآخرين">
        <p>
          إعلانك ومحتواه — بما في ذلك الصور والمنطقة ونقطة الخريطة إن حدّدتها — معروض
          علناً لكل زوّار المنصة. يظهر رقم هاتفك للمشترين فقط إذا اخترت إظهاره؛ وإن أخفيته
          يتواصلون معك عبر الرسائل داخل المنصة. اسم متجرك وشعاره وبياناته العامة تظهر في
          صفحة متجرك.
        </p>
      </Section>

      <Section title="5. مع من نشارك المعلومات">
        <List
          items={[
            'مزوّدو الخدمة الذين نعتمد عليهم لتشغيل المنصة (الاستضافة، تخزين الصور، إرسال البريد والإشعارات)، وبالقدر اللازم لأداء خدماتهم فقط.',
            'المندوبون الميدانيون والإدارة، للاطلاع على بيانات المتاجر التي يسجّلونها أو يراجعونها ومتابعة اشتراكاتها.',
            'الجهات المختصة عند وجود طلب قانوني نظامي، أو لحماية حقوق المنصة ومستخدميها.',
          ]}
        />
        <p className="pt-1">نحن لا نبيع بياناتك الشخصية لأطراف ثالثة لأغراض تسويقية.</p>
      </Section>

      <Section title="6. ملفات تعريف الارتباط والتخزين المحلي">
        <p>
          نستخدم ملفات تعريف الارتباط والتخزين المحلي في متصفحك للحفاظ على جلستك مسجّلة
          الدخول، وتذكّر تفضيلاتك، وتشغيل ميزات مثل المقارنة والمفضلة. تعطيلها قد يمنع
          أجزاءً من المنصة من العمل بشكل صحيح.
        </p>
      </Section>

      <Section title="7. أمن المعلومات">
        <p>
          نتخذ إجراءات تقنية وتنظيمية معقولة لحماية بياناتك، منها تشفير كلمات المرور
          والاتصال المشفّر وتقييد الوصول الداخلي. ومع ذلك، لا توجد وسيلة نقل أو تخزين
          إلكتروني آمنة بنسبة 100٪، ولا يمكننا ضمان الأمان المطلق.
        </p>
      </Section>

      <Section title="8. مدة الاحتفاظ بالبيانات">
        <p>
          نحتفظ ببياناتك ما دام حسابك نشطاً. بعد حذف الحساب، نُخفي ملفك الشخصي، لكننا
          ملزمون قانونياً بالاحتفاظ بالسجلات المحاسبية لمدة (10) سنوات، وبسجلات الدخول
          والأمان لمدة تتراوح بين سنة وثلاث سنوات، وذلك للوفاء بالتزاماتنا القانونية
          والمحاسبية، ولإتاحتها للجهات المختصة عند الطلب، ولحلّ النزاعات ومنع الاحتيال.
        </p>
      </Section>

      <Section title="9. حقوقك">
        <List
          items={[
            'الاطلاع على بياناتك وتعديلها من إعدادات الحساب.',
            'حذف إعلاناتك في أي وقت.',
            'إيقاف الإشعارات الفورية والبريدية.',
            'إنهاء جلسات الأجهزة الأخرى من إعدادات أمان الحساب.',
            // Play policy requires the in-app path to be the stated one — "contact us"
            // is a rejection reason. Points at the control in
            // /account/settings/profile; §8 (retention) is unchanged and still governs
            // what survives deletion.
            'حذف حسابك نهائياً من إعدادات الحساب في أي وقت.',
          ]}
        />
      </Section>

      <Section title="10. خصوصية الأطفال">
        <p>
          المنصة موجّهة لمن أتمّ الثامنة عشرة. لا نجمع عن قصد بيانات من هم دون هذه السن،
          وإذا تبيّن لنا ذلك نحذف البيانات.
        </p>
      </Section>

      <Section title="11. التعديلات على هذه السياسة">
        <p>
          قد نحدّث هذه السياسة من وقت لآخر. سننشر النسخة المحدّثة على هذه الصفحة مع تعديل
          تاريخ «آخر تحديث»، ونخطرك بالتغييرات الجوهرية.
        </p>
      </Section>

      <Section title="12. التواصل معنا">
        <p>
          لأي سؤال بخصوص خصوصيتك أو لطلب حذف بياناتك، تواصل معنا عبر صفحة{' '}
          <a href="/contact" className="text-blue-600 hover:underline font-medium">اتصل بنا</a>.
        </p>
      </Section>
    </StaticPage>
  );
}
