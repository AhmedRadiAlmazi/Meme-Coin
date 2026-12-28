# FALQO Radar (`عين الصقر`) — UI/UX & Localization Spec (Phase 0)

**الهوية:** `FALQO RADAR — Crypto Intelligence Terminal`  
**الشعار:** *See Beyond the Hype. | شاهد ما وراء الضجيج.*  
**الهدف:** واجهة بيانات أصلية، هادئة، عالية الوضوح، ومتوافقة مع **WCAG 2.2 AA** دون تقليد أي منصة منافسة.

---

## 1. نظام الألوان والخطوط

| الرمز | اللون | الاستخدام |
| :--- | :--- | :--- |
| Deep Space | `#080D19` | خلفية اللوحة الرئيسية |
| Cosmic Navy | `#131E35` | بطاقات البيانات والأسطح المرتفعة |
| Radar Cyan | `#00C8E5` | المؤشرات الأساسية، الروابط النشطة، خط الرادار |
| Falcon Gold | `#F4C44E` | هوية FALQO، الشارات المميزة |
| Cosmic Purple | `#7868E6` | عناصر التحليل الثانوي والتصنيفات |
| Verified Green | `#34D399` | فحص متحقق منه (`verified`) |
| Warning Yellow | `#FCD34D` | تحذير (`warning`) / بيانات قديمة (`stale`) |
| High-Risk Red | `#FDA4AF` | مخاطر مرتفعة (`high_risk`) |
| Neutral Gray | `#CBD5E1` | غير معروف / غير متوفر / غير منطبق |

**الخطوط الحالية (معاد استخدامها):**
- إنجليزي/رقمي: `Space Grotesk` (عناوين) + `Inter` (نص) + `JetBrains Mono` (`tabular-nums` للعناوين والأرقام والأسعار فقط، **`direction: ltr; unicode-bidi: isolate`** دائماً).
- عربي: `Alexandria` (عناوين) + `IBM Plex Sans Arabic` (نص).

---

## 2. هيكل الصفحات الرئيسية

1. **Market Overview (`/radar`):** شريط بحث عالمي (الاسم/الرمز/Mint/Pair) + قوائم حية حسب توفر البيانات (تُخفى أي قائمة لا تكفي بياناتها) + حالة الشبكة والمزودين + تنويه "ليست توصية استثمارية".
2. **Token Analytics (`/token/[chain]/[address]`):**
   - رأس العملة: الشعار، الاسم، الرمز، الشبكة، زر نسخ العنوان، روابط المستكشف، وشارة وقت آخر تحديث.
   - لوحة المخاطر الشفافة: 3 مؤشرات منفصلة (`Risk Level`، `Data Coverage`، `Data Confidence`).
   - تبويبات `Lazy Loaded` لترشيد الحصة المجانية:
     - `Overview & Market` (مباشر)
     - `Security Checks` (مباشر)
     - `Chart` (Phase 2 — يُجلب عند الفتح فقط)
     - `Holders` (Phase 3 — يُجلب عند الفتح فقط)
3. **Compare (`/compare`, Phase 2):** جدول ومقارنة بيانية لـ 2–5 عملات مع إبراز فوارق التوقيت والقيم المفقودة.
4. **Watchlists (`/watchlists`, Phase 2):** قوائم محلية بالكامل في المتصفح (`LocalStorage` / `IndexedDB`).
5. **System Status (`/status`):** حالة API وRPC ومزودي السوق والأمان دون تفاصيل داخلية.
6. **Transparency Pages:** `/about`, `/methodology`, `/sources`, `/privacy`, `/terms`.

---

## 3. متطلبات التجربة وإمكانية الوصول (`WCAG 2.2 AA`)

- `Skeleton Loading` واضح أثناء جلب البيانات.
- `Empty States` و`Error States` مفيدة مع زر إعادة المحاولة.
- تنقل كامل بلوحة المفاتيح (`focus-visible` عالي التباين + `skip-link`).
- احترام `prefers-reduced-motion` لحركة مسح الرادار.
- تباين ألوان `>= 4.5:1` للنصوص الأساسية والثانوية.
- زر **Copy Address** مع تأكيد مرئي (`Copied`).
- تصميم **Mobile-first** وجداول قابلة للتمرير الأفقي بسلاسة على الهواتف منخفضة المواصفات.
- Light Mode: **اختياري / مؤجّل** حتى لا يضاعف جهد الصيانة في Phase 1.

---

## 4. استراتيجية دعم اللغات (5 لغات + `RTL`/`LTR`)

1. **المرحلة 1:** `English (en)` + `العربية (ar)` (مكتملة القاعدة ومحدثة لكل النصوص والفحوصات الجديدة).
2. **المرحلة 2:** `简体中文 (zh-CN)` + `Español (es)` + `Русский (ru)`.
3. **قاعدة الاتجاه:**
   - `ar` = `dir="rtl"` مع الحفاظ على `dir="ltr"` للعناوين (`Mint`/`Pair`) والأرقام والأسعار والرسوم البيانية.
   - توثيق أي نص يحتاج مراجعة بشرية متخصصة في ملف `locales/REVIEW_STATUS.md` قبل اعتباره نهائياً.
4. **SEO العالمي:** `hreflang` + `Canonical URLs` + `Open Graph` + `Twitter Cards` + `sitemap.xml` / `robots.txt` ديناميكي دون توليد آلاف الصفحات الفارغة تلقائياً.
