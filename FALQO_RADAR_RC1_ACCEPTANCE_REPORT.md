# FALQO RADAR — Release Candidate 1 (RC1) Acceptance Report

**الفرع:** `fix/radar-production-readiness`  
**Commit Hash:** `4db98e78b905debf90b4b3cfd53e8ba0f75b468d`  
**Cloudflare Worker Version ID (Preview):** `e57c3892-798e-46d6-bff8-9236f55c643d`  
**رابط المعاينة المعزول (Preview URL):** `https://e57c3892-app.falqo.workers.dev`  
**حالة الإنتاج (Production):** **لم يُمس مطلقاً (0% Traffic إلى RC1)** — الإنتاج لا يزال على `8f3852d4-44f0-404b-97a6-6b3f9f77d239` (Deployment `fa015741-5095-46c0-bacd-69eaba4c95e9`).

---

## القرار النهائي: **NO-GO للترقية الفورية إلى Production (جاهز كـ RC1 Preview للمراجعة)**

الإصدار المرشح **RC1** مستقر وظيفياً وأمنياً ومنشور كـ Preview معزولة ناجحة، **لكن لا نوصي بالترقية إلى Production قبل استكمال الفحص البصري الفعلي بـ Playwright (`qa-playwright.mjs`) وLighthouse** اللذَين تعذّر تنفيذهما في هذه البيئة بسبب تعثّر تنزيل ثنائي Chromium (تجاوز 7 دقائق دون اكتمال).

---

## 1. بيانات الإصدار وحالة Git

- **الفرع النشط:** `fix/radar-production-readiness` (تم التحقق عبر `git branch --show-current`).
- **RC1 Commit:** `4db98e78b905debf90b4b3cfd53e8ba0f75b468d` (حُفظت جميع التعديلات).
- **بوابة منع النشر الآلي:** `npm run deploy:vinext` معطّل عمداً ويُخرج `Exit 1` مع رسالة تتطلب موافقة المالك الصريحة.
- **حجم الحزمة المرفوعة:** `1689.25 KiB / gzip: 497.57 KiB`، زمن الإقلاع `87 ms`.
- **خطة الحذف أو التراجع:**
  - لحذف نسخة Preview فقط: `npx cf workers versions delete e57c3892-798e-46d6-bff8-9236f55c643d` (لا يؤثر على الإنتاج).
  - لاستعادة الإنتاج إلى الإصدار الأقدم (عند موافقة المالك فقط): Version `032bab0f-40af-4d3b-95cd-63c9c4b06c76` (Deployment `77e345dd-974b-4d6f-ba22-86ff7c83bb4a`).

---

## 2. نتائج الاختبارات الفعلية على `RC1`

| الفحص | الأمر / الهدف | النتيجة |
| :--- | :--- | :---: |
| TypeScript Check (Deterministic) | `npm run typecheck` (مع تنظيف `.next/types` + `next typegen` + `tsc --noEmit`) | **PASS (`EXIT 0`)** |
| Unit & Regression Tests | `npm test` (`tests/radar.test.ts`) | **PASS (`22/22`, 7 suites)** |
| i18n Parity (5 languages) | `npm run test:i18n` | **PASS (`en/ar/zh/es/ru`: 264/264)** |
| Vinext / Workers Build | `npm run build:vinext` | **PASS (`EXIT 0`)** |
| Cloudflare Preview Upload | `cf workers versions create --tag falqo-radar-rc1` | **PASS (`e57c3892-798e-46d6-bff8-9236f55c643d`)** |
| Live Preview Smoke Test | `/`, `/radar`, `/discover`, `/compare`, `/alerts`, `/status`, `/api/v1/health` | **ALL HTTP 200** |
| Live Preview `null`-score fix | `/api/inspect?mint=C1J3ws...XMQ&cluster=devnet` | **PASS (`"score": null, "riskLevel": "insufficient_data", "dataCoverage": 0.44`)** |
| Live Production Unchanged Check | `cf workers deployments list --worker-id app` | **PASS (100% still on `8f3852d4`)** |
| PostCSS in Worker Bundle | فحص 205 ملف `.js/.mjs` داخل `.cloudflare/output` | **PASS (`POSTCSS_STRING_REFS=0`)** |
| Playwright 5-lang / 7-viewport E2E | `website/scripts/qa-playwright.mjs` | **NOT RUN (Blocked)** — تنزيل Chromium في `ms-playwright` لم يكتمل وأُلغي بعد >7 دقائق |
| Lighthouse | Desktop / Mobile | **NOT RUN (Blocked)** — نفس السبب أعلاه |

---

## 3. سجل المخاطر الأمنية المقبولة مؤقتاً (`PostCSS`)

| الحزمة | المسار | الخطورة | قابلية الاستغلال في RC1 | القرار وتاريخ المراجعة |
| :--- | :--- | :---: | :--- | :--- |
| `postcss@8.4.31` | `node_modules/next/node_modules/postcss` | High (Build-time) | **صفر على Worker Runtime** (`POSTCSS_STRING_REFS=0` داخل `.cloudflare/output`؛ النسخة المستخدمة من Tailwind/Vite هي **`8.5.35`** المحدّثة). | مقبول مؤقتاً داخل Preview فقط. المراجعة التالية: عند صدور تحديث متوافق بين `next@16` و`vinext`. |

---

## 4. محرك المخاطر وحالة `wSOL` (`100/100` مع `68% Coverage`)

- **السبب:** معادلة `v1.0.0` تطبع `totalEarned / totalAvailable * 100`. وبما أن `metadata_mutability` (5) و`holder_concentration` (15) غير مدمجَين بعد، ومع غياب بعض بيانات السوق يظهر `68/68 = 100`.
- **الإصلاح المنفّذ في RC1:**
  - عرض نسبة التغطية مباشرة بجوار الدرجة: **`100/100 (68%)`** مع عبارة صريحة: *"Score reflects checked factors only — never guarantees absolute safety."*
  - إضافة ملاحظة بروتوكولية خاصة بـ **Wrapped SOL (`wSOL`)** توضح أن حقل `SPL supply` يرجع `0` بحكم تصميم البروتوكول.
  - إضافة اختبارات Regression جديدة في `tests/radar.test.ts` (لـ `wSOL` وللسقف العام المشترك).

---

## 5. الحصص المشتركة للخدمات المجانية (`FreeTierBudgetManager`)

تمت الترقية إلى 4 طبقات في `website/lib/radar/budget.ts`:
1. **Provider Global Budget:** مشترك عبر Mainnet وDevnet عند استخدام مفتاح API نفسه (لا يمكن لـ Devnet + Mainnet تجاوز السقف العالمي للمزود معاً).
2. **Network Budget & Circuit Breaker:** معزول لكل `(provider, chain)` حتى لا تُعطّل أخطاء Devnet شبكة Mainnet.
3. **Endpoint Credit Weighting:** عبر معامل `costUnits` في `recordAttempt`.
4. **Client Rate Limiter:** sliding-window لكل عميل (IP hashed).

> **قيد معماري مُعلَن بشفافية:** ضمن **Cloudflare Workers Free** لا تتوفر عدادات عالمية دقيقة مضمونة عبر جميع الـ Isolates بدون Durable Objects؛ لذلك نعتمد على Edge Cache + Request Coalescing + السقوف المحافظة + عدم ربط أي بطاقة دفع بمزودي الخدمات.

---

## 6. حالة CSP

- **الوضع الفعلي على Preview (`https://e57c3892-app.falqo.workers.dev/radar`):**
  - `Content-Security-Policy-Report-Only`: **مفعّل ومرصود حياً** مع بقية Security Headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).
- **الخطوة التالية:** بعد اختبار التصفح الفعلي بـ Playwright على Preview والتأكد من صفر مخالفات CSP في Console، يُحوَّل الرأس من `Report-Only` إلى `Enforcing`.

---

## 7. كيفية إكمال آخر خطوتين محلياً قبل قرار `GO`

السكربت جاهز في المستودع: `website/scripts/qa-playwright.mjs`.
```powershell
cd "d:\Meme Coin\falqo-coin\website"
npx playwright install chromium
$env:QA_BASE_URL="https://e57c3892-app.falqo.workers.dev"
node scripts/qa-playwright.mjs
```
سيحفظ هذا السكربت لقطات شاشة اللغات الخمس (`en/ar/zh/es/ru`) واختبار المقاسات (`320px–1920px`) وقائمة الهاتف وتقرير `qa-report.json` في `d:\Meme Coin\falqo-coin\qa-screenshots\`.
