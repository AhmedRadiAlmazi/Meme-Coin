# FALQO Radar (`عين الصقر`) — Current State Audit (Phase 0)

**تاريخ الفحص:** 2026-12-28  
**النطاق:** `d:\Meme Coin\falqo-coin\website` + البنية التحتية الحالية على Cloudflare Workers  
**الحالة:** Phase 0 — قراءة وتدقيق فقط (دون تعديل أي كود أو نشر أي تغييرات)

---

## 1. ملخص تنفيذي

توجد داخل المشروع نسخة أولية عاملة من أداة **FALQO Radar (`عين الصقر`)** مبنية على **Next.js App Router + vinext + Cloudflare Workers**، لكنها مصممة حالياً كـ **أداة فحص بسيطة ومرافقة لموقع عملة FALQO** وليست بعد منصة تحليل مستقلة متعددة الوحدات.

- **نقاط القوة الحالية:**
  - واجهة نظيفة وسريعة (`FalconRadar.tsx` + `RadarPageClient.tsx`) تدعم العربية والإنجليزية (`RTL`/`LTR`) ووضع `Devnet`/`Mainnet`.
  - نقطة نهاية `/api/inspect` تقرأ فعلياً من `Solana JSON-RPC` (`getAccountInfo` بترميز `jsonParsed`) ومن `DexScreener API` بالتوازي مع مهلة زمنية `6s`.
  - لا تطلب ربط محفظة (`Read-Only`) ولا تخزن مفاتيح خاصة.
  - بنية النشر جاهزة على Cloudflare Workers عبر `vinext` و`cf` (`website/cloudflare.config.ts`).
- **أبرز الفجوات والمخاطر التقنية:**
  - **غياب التخزين المؤقت الموزّع:** كل من `/api/inspect` و`/api/token-stats` يستخدمان `new Map()` في الذاكرة المحلية للعزل (`Isolate`) — وهذا يُفقد مع إعادة التشغيل ولا يُشارَك بين مراكز بيانات Cloudflare أو بين العزل المختلفة.
  - **غياب `observability`:** ملف `website/cloudflare.config.ts` لا يفعّل `observability.enabled` أو `observability.traces.enabled`.
  - **غياب قواعد البيانات أو التخزين:** لا توجد روابط `D1` أو `KV` أو `R2` أو `Cache API` في `cloudflare.config.ts` (فقط `ASSETS`).
  - **غياب الحماية على APIs:** لا يوجد Rate Limiting، ولا CORS policy صريحة، ولا Turnstile، ولا CSP، ولا Circuit Breaker، ولا Request Coalescing.
  - **غياب فحوصات `Token-2022` التفصيلية و`Metaplex Metadata`:** الكود يميز اسم البرنامج (`spl-token` / `token-2022`) لكنه لا يفحص امتدادات مثل `TransferFeeConfig`، `PermanentDelegate`، `TransferHook`، `DefaultAccountState`، ولا `Update Authority` أو `isMutable`.
  - **غياب فصل درجة المخاطر عن ثقة البيانات:** `score` الحالي (0–100) يدمج غياب البيانات السوقية كصفر/معلومة دون فصل صريح بين `Risk Level` و`Data Confidence` و`Data Coverage`.
  - **نقص اللغات:** `lib/i18n.ts` يدعم لغتين فقط (`en`, `ar`) وليس 5 لغات (`en`, `ar`, `zh-CN`, `es`, `ru`).
  - **تضارب URL لـ Solana RPC العام:** يستخدم الكود `https://api.mainnet-beta.solana.com`، بينما يشير توثيق Solana الحالي إلى `https://api.mainnet.solana.com` كعنوان عام رسمي مع التنبيه بأنه غير مخصص للإنتاج.
  - **خلل خفي في Fallback لـ Market Cap:** عند غياب `marketCap` في `inspect/route.ts:174` يتم استخدام `best.fdv` لحساب `liquidityToMcapPct` دون تمييز واضح في النتيجة للمستخدم.

---

## 2. جرد البنية الحالية (`website/`)

| المكون | المسار الفعلي | الحالة والتفاصيل |
| :--- | :--- | :--- |
| إطار العمل | `website/package.json` | `next ^15.1.6`, `react ^19.0.0`, `vinext ^1.4.9`, `@vinext/cloudflare ^1.5.1`, `vite ^8.4.6`, `cf ^1.4.0`, `tailwindcss ^3.4.17` |
| إعداد Cloudflare Worker | `website/cloudflare.config.ts` | Worker باسم `app`، `entrypoint: "vinext/server/fetch-handler"`، `compatibilityDate: "2026-12-28"`، `env: { ASSETS: bindings.assets() }` |
| إعداد Vite | `website/vite.config.ts` | `vinext()` + `@cloudflare/vite-plugin` مع `rsc` و`ssr` |
| إعداد Next.js | `website/next.config.mjs` | `images: { unoptimized: true }` فقط — بدون `headers()` (CSP / HSTS / X-Frame-Options) |
| الصفحة الرئيسية | `website/app/page.tsx` + `components/FalqoSite.tsx` | صفحة مشروع FALQO (1,154 سطراً) تتضمن قسماً مدمجاً من `FalconRadar` |
| صفحة الرادار | `website/app/radar/page.tsx` + `components/RadarPageClient.tsx` | صفحة مستقلة `/radar` تشغّل `FalconRadar` بوضع `mode="full"` |
| مكون الرادار | `website/components/FalconRadar.tsx` | 577 سطراً: بحث بعنوان `mint` فقط، تبديل `mainnet-beta`/`devnet`، عينات سريعة، عرض 5 فحوصات أساسية ومؤشرات سوقية وروابط خارجية |
| API فحص العملة | `website/app/api/inspect/route.ts` | 324 سطراً: `GET /api/inspect?mint=&cluster=` — يجمع `getAccountInfo` و`DexScreener` ويحسب `score` (30+30+20+10+10) |
| API إحصائيات FALQO | `website/app/api/token-stats/route.ts` | 232 سطراً: `GET /api/token-stats` — يعيد `pre_launch` حالياً طالما `NEXT_PUBLIC_FALQO_MINT` فارغ |
| نظام الترجمة | `website/lib/i18n.ts` | 672 سطراً: `en` و`ar` فقط مع `dir: "ltr" | "rtl"` |
| الأدلة الموثقة | `website/lib/evidence.ts` | 45 سطراً: ثوابت Devnet الموثقة من `deployment.json` و`smoke-test.md` |
| الخطوط والتصميم | `website/app/layout.tsx` + `app/globals.css` | `Space Grotesk`, `Inter`, `Alexandria`, `IBM Plex Sans Arabic`, `JetBrains Mono` مع متغيرات ألوان WCAG 2.2 AA (`#070b16`, `#22d3ee`, `#f4c44e`) |
| متغيرات البيئة | `website/.env.example` | `NEXT_PUBLIC_FALQO_MINT`, `NEXT_PUBLIC_SOLANA_CLUSTER`, `SOLANA_RPC_URL` — لاحظ عدم تطابق أسماء المتغيرات مع `inspect/route.ts` الذي يقرأ `SOLANA_MAINNET_RPC_URL` و`SOLANA_DEVNET_RPC_URL`! |
| الاختبارات | لا يوجد في `website/` | توجد اختبارات وحدة في `token/tests/` و`finance/` فقط؛ لا توجد أي اختبارات آلية للـ `website/` أو `/api/inspect` |

---

## 3. تقييم الأبعاد المطلوبة في المرحلة صفر

### 3.1 الأداء والتخزين المؤقت
- الكاش الحالي (`Map` بـ TTL 30 ثانية في `/api/inspect` و60 ثانية في `/api/token-stats`) غير فعّال على Cloudflare Workers لأن كل Worker isolate يملك ذاكرة منفصلة.
- الحد الأقصى لـ `cache` في `/api/inspect` هو `100` عنصر مع حذف FIFO فقط.
- لا يوجد `Request Coalescing` (دمج الطلبات المتزامنة لنفس `mint`).

### 3.2 الحماية والأمان
- **جيد:** تحقق Regex صارم من عنوان `mint` (`/^[1-9A-HJ-NP-Za-km-z]{32,44}$/`), عدم استخدام `dangerouslySetInnerHTML`, عدم طلب ربط محفظة.
- **مفقود:** Rate Limiting، حماية من `Denial-of-Wallet` / استنزاف الحصة المجانية، CSP/Security Headers، تنقية شاملة لروابط `pairUrl` القادمة من `DexScreener` (التأكد من `https://` والدومين المسموح قبل عرضها كـ `href`).
- **مخاطرة:** `token-stats/route.ts` يعيد `err.message` الخام في استجابة `503` (تسريب محتمل لتفاصيل داخلية).

### 3.3 قابلية التوسع والاعتماديات
- لا توجد طبقة `BlockchainAdapter` أو `DataProvider`. منطق `Solana` و`DexScreener` مدمج مباشرة داخل `route.ts`.
- عند استخدام `DexScreener` كمصدر وحيد للسوق و`Solana public RPC` كمصدر وحيد للسلسلة، يؤدي أي `429` إلى تعطل جزئي أو كامل.

### 3.4 الرصد والمراقبة
- غياب `observability` و`traces` في `cloudflare.config.ts`.
- غياب `/api/v1/health` وصفحة `/status`.

---

## 4. المخاطر التقنية المكتشفة

| # | الخطر | الشدة | التأثير | التوصية في المعمارية الجديدة |
| :--- | :--- | :--- | :--- | :--- |
| 1 | استخدام `Map` ككاش داخل Worker Isolate | عالية | استنزاف سريع لحصة RPC وDexScreener عند أي زيادة في الزوار | استخدام `Cache API` + `D1` (للملخصات) + `Request Coalescing` |
| 2 | عدم تطابق متغيرات بيئة RPC بين `.env.example` و`inspect/route.ts` | متوسطة | تجاهل RPC المخصص والعودة للـ Public RPC المحدود | توحيد الإعدادات عبر `ProviderConfig` موثق وملف `env.d.ts` |
| 3 | خلط `marketCap` مع `fdv` في حساب `liquidityToMcapPct` | متوسطة | عرض نسبة غير دقيقة للعملات ذات معروض متداول غير معروف | الفصل التام بين `marketCap` و`fdv` وإرجاع `null` عند عدم المعرفة |
| 4 | غياب فحص `Token-2022` و`Metadata` | عالية | تفويت مخاطر حرجة مثل `TransferFee` و`PermanentDelegate` و`TransferHook` | تحليل `parsed.info.extensions` وPDA الميتاداتا في `SolanaRpcProvider` |
| 5 | عدم وجود Rate Limiting أو Budget Manager | عالية | احتمال إيقاف الموقع مؤقتاً عند هجوم آلي أو ضغط مفاجئ | بناء `Free-Tier Budget Manager` + Cloudflare WAF/Rate Limiting |
| 6 | تسريب `err.message` في `/api/token-stats` | منخفضة | كشف تفاصيل داخلية عن الأعطال | استبدالها برسائل أخطاء موحدة مع تسجيل داخلي منظم |
| 7 | غياب `observability` في `cloudflare.config.ts` | متوسطة | صعوبة تشخيص أعطال الإنتاج ومعدلات Cache Hit | تفعيل `observability.enabled` و`traces.enabled` عند الانتقال للمرحلة 1 |

---

## 5. الخلاصة

المشروع يمتلك أساساً نظيفاً وقابلاً للتطوير المباشر دون إعادة بناء الموقع من الصفر. يمكن **الحفاظ الكامل** على موقع `FALQO` الحالي وصفحة `/radar` الحالية كـ legacy-compatible routes أثناء بناء منصة `FALQO Radar` بشكل معياري تدريجي يبدأ بـ **Phase 1 (Core Radar MVP)** على `Solana`.
