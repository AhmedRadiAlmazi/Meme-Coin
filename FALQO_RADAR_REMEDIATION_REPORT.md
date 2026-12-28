# FALQO RADAR — Critical Remediation Report

**الفرع:** `fix/radar-production-readiness`  
**التاريخ:** 2026-12-28  
**حالة النشر على الإنتاج:** **لم يتم تنفيذ أي نشر (Deploy) أو تراجع (Rollback) على Production.**

---

## 1. ملخص ما تم إصلاحه فعليًا (قبل / بعد)

| المشكلة السابقة | السبب الجذري | الملفات المعدلة | الإصلاح المنفّذ | التحقق الفعلي |
| :--- | :--- | :--- | :--- | :--- |
| **5 ثغرات Moderate في `fflate`/`satori`/`@vercel/og`/`vinext`** | إصدار `fflate@0.7.3` داخل `satori` | `website/package.json`, `website/package-lock.json` | إضافة override جراحي `"fflate": "0.7.5"` دون استخدام `npm audit fix --force` أو كسر `vinext@1.4.9` | `npm audit`: انخفضت الثغرات من **7 → 2** |
| **خطأَي TypeScript (`tsc --noEmit`)** | غياب تعريفات `cloudflare:workers` وملف `.next/types/validator.ts` قديم | `website/types/cloudflare-workers.d.ts`, regenerated `.next/types` | إضافة تعريف ambient نظيف بدون `@ts-ignore` أو `any` + إعادة توليد أنواع Next.js | `npm run typecheck`: **EXIT 0 (0 errors)** |
| **تحويل `risk.score = null` إلى `0` في `/api/inspect`** | السطر `score: risk.score ?? 0` وإسقاط `insufficient_data` إلى `unlisted` | `website/app/api/inspect/route.ts`, `website/components/FalconRadar.tsx` | الحفاظ على `score: number | null` وحالة `insufficient_data` و`elevated` + عرض `Coverage` و`Confidence` بشكل منفصل | اختبار حي على `FALQ Devnet`: أرجع `"score": null, "riskLevel": "insufficient_data", "dataCoverage": 0.44` |
| **استخدام اللون الأخضر لـ `Lower Observed Risk`** | استخدام `badge-verified` (`#34d399`) و`text-emerald-400` | `website/app/globals.css`, `website/components/TokenAnalyticsClient.tsx`, `website/components/FalconRadar.tsx`, `website/components/DiscoverPageClient.tsx` | إضافة `badge-neutral-risk` بلون سماوي محايد وإزالة الأخضر عن تصنيف المخاطر ومؤشرات `Observed OK` | مراجعة الكود + Build ناجح |
| **عدم فصل Mainnet عن Devnet في Circuit Breaker والحصص** | مفتاح `budgetManager` كان يعتمد على `providerId` فقط | `website/lib/radar/budget.ts`, `website/lib/radar/solana-rpc.ts`, `website/lib/radar/onchain-intel.ts` | فصل المفاتيح بـ `${providerId}::${chain}` وإضافة حدود يومية وشهرية | اختبار وحدة + `/api/v1/health` يُظهر فصل `alchemy-rpc (solana)` عن `(solana-devnet)` |
| **تخفيض TTL للكاش دون قياس** | تعديل غير محفوظ خفّض TTL في `discovery.ts` (`180→60`) و`token-service.ts` (`45→20`) | `website/lib/radar/discovery.ts`, `website/lib/radar/token-service.ts` | إرجاع القيم المحافظة (`180s/600s` لـ discovery و`45s/300s` لـ token-service) | مراجعة الكود + اختبارات الضغط |
| **غياب CSP وPer-IP Rate Limiting** | لم يكن هناك `middleware.ts` يطبق الحدود والـ headers على Vinext | `website/middleware.ts` | إضافة `Content-Security-Policy-Report-Only` + Security Headers + Sliding-window rate limiter خصوصي (IP hashed) يرجع `429` | اختبار حي: `RATE_LIMIT_429_COUNT=3` من أصل 15 طلباً سريعاً + ظهور CSP Report-Only |
| **عدم ربط `reports.ts` و`/alerts` وغياب قائمة الهاتف** | نقص ربط في الواجهة | `website/components/TokenAnalyticsClient.tsx`, `website/components/RadarShell.tsx`, `website/components/RadarPageClient.tsx` | ربط أزرار `Export JSON` و`Export CSV` و`Share Summary` + إضافة رابط `/alerts` + إضافة قائمة تنقل Drawer للهاتف | مراجعة الكود + Build ناجح |
| **غياب سكربتات الاختبار وCI وبوابة أمان النشر** | `package.json` بلا `test`/`typecheck`/`predeploy:check` | `website/package.json`, `website/scripts/check-i18n.ts`, `.github/workflows/radar-ci.yml` | إضافة سكربتات واضحة، تعطيل `deploy:vinext` غير المعتمد، وإنشاء GitHub Actions CI | `typecheck` + `test` (20/20) + `test:i18n` (5/5) + `build:vinext` كلها **PASS** |
| **توثيق حد التغطية الحالي (80%)** | `metadata_mutability` (5) و`holder_concentration` (15) غير مدمجين بعد | `FALQO_RISK_SCORING_METHODOLOGY.md`, `website/components/TokenAnalyticsClient.tsx` | توضيح صريح بأن الحد الأقصى الحالي هو 80% ولا تُحتسب المؤشرات الغائبة كنقاط إيجابية | اختبار Regression يثبت `coverage <= 0.80` |
| **روابط خارجية في `FalconRadar.tsx`** | استخدام `rel="noreferrer"` فقط | `website/components/FalconRadar.tsx` | التحديث إلى `rel="noopener noreferrer nofollow"` | مراجعة الكود |

---

## 2. حالة الثغرات المتبقية (`npm audit`)

بعد المعالجة الجراحية لـ `fflate`:
- **تم إصلاح:** 5 ثغرات Moderate (`fflate`, `satori`, `@vercel/og`, `vinext`, `@vinext/cloudflare`).
- **متبقٍ (Build-time فقط):**
  - `postcss <= 8.5.22` (High — `node_modules/next/node_modules/postcss`, عبر `next@15.5.31`).
  - **قابلية الاستغلال في مشروعنا:** منخفضة جداً/غير قابلة للاستغلال في runtime على Cloudflare Workers لأن `postcss` يعمل أثناء البناء فقط على ملفات CSS الداخلية الخاصة بنا ولا يعالج CSS من مدخلات المستخدم.
  - **سبب عدم الترقية الفورية:** الحل الوحيد من npm هو `next@16.5.3` (تغيير major قد يكسر التوافق مع `vinext@1.4.9`).
  - **التوصية:** متابعة إصدار متوافق من `next` / `vinext` في التحديث الدوري القادم.

---

## 3. وضع الإنتاج وخطة الاستعادة (لم يُنفَّذ أي تغيير)

- **النسخة المنشورة حالياً على Production (100%):** Version `8f3852d4-44f0-404b-97a6-6b3f9f77d239` (Deployment `fa015741-5095-46c0-bacd-69eaba4c95e9` — مطابقة لـ Commit `04a64ec`).
- **الإصدار السابق للاستعادة (Rollback Target):** Version `032bab0f-40af-4d3b-95cd-63c9c4b06c76` (Deployment `77e345dd-974b-4d6f-ba22-86ff7c83bb4a`).
- **بوابة النشر المضافة:** تم تعطيل `npm run deploy:vinext` لمنع أي نشر تلقائي غير معتمد.
- **التوصية:** عدم التراجع الفوري دون موافقة المالك؛ بدلاً من ذلك اعتماد إصلاحات الفرع `fix/radar-production-readiness` ونشرها كـ **Preview** أولاً بعد استكمال الفحص البصري بـ Playwright/Lighthouse، ثم قرار المالك الصريح بترقية الإنتاج.

---

## 4. قيود إدارة الحصص (بشفافية تامة)

على خطة **Cloudflare Workers Free** (بدون Durable Objects مدفوعة/usage-based)، العدادات داخل ذاكرة كل Worker Isolate ليست عالمية عبر جميع مراكز البيانات. ولذلك اعتمدنا استراتيجية دفاعية مجانية متعددة الطبقات:
1. Edge Cache API (`caches.default`) مع TTL محافظ (`45s/300s` للتوكنات و`180s/600s` للاكتشاف).
2. Request Coalescing داخل الـ Isolate لمنع العواصف المتزامنة.
3. Circuit Breakers وعدادات يومية/شهرية معزولة لكل `(provider, chain)`.
4. Per-client sliding-window Rate Limiter في `middleware.ts` باستخدام hash غير قابل للعكس لـ IP.
5. لا توجد أي فوترة أو ترقية تلقائية مفعّلة.
