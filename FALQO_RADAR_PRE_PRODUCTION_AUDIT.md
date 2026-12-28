# FALQO RADAR — Pre-Production Readiness Audit

**تاريخ التدقيق:** 2026-12-28 (15:48+03:00 / 12:48Z)  
**النطاق:** منصة **FALQO Radar (عين الصقر)** — Phase 4 + دعم اللغات الخمس (`EN`, `AR`, `ZH`, `ES`, `RU`)  
**الجهة المنفّذة للتدقيق:** مراجعة مستقلة فعلية على الكود، الاختبارات، البناء، نقاط API الحية، وإعدادات Cloudflare Workers.  
**إجراء النشر خلال هذا التدقيق:** **لم يتم تنفيذ أي نشر (Deploy) أو تعديل على Production.**

---

## القرار النهائي: **NO-GO**

لا يُوصى باعتماد الإصدار الحالي للإنتاج قبل معالجة الأخطاء الحرجة والمتوسطة الموثّقة أدناه، وإتمام الفحص البصري الفعلي في المتصفح (Lighthouse + لقطات شاشة للغات الخمس + اختبار الهاتف).

> **تنبيه تشغيلي حرج جداً:**  
> أظهر فحص `npx cf workers deployments list --worker-id app` أن النسخة `8f3852d4-44f0-404b-97a6-6b3f9f77d239` (Deployment `fa015741-5095-46c0-bacd-69eaba4c95e9`) **منشورة بالفعل على بيئة الإنتاج بنسبة 100%** بتاريخ `2026-12-28T12:47:32.414094Z` (قبل بدء هذا التدقيق مباشرة).  
> الإصدار السابق الجاهز للاستعادة (Rollback) متوفر: Deployment `77e345dd-974b-4d6f-ba22-86ff7c83bb4a` (Version `032bab0f-40af-4d3b-95cd-63c9c4b06c76`).

---

## ملخص تنفيذي سريع (مقابل شروط الموافقة)

| شرط الموافقة | الحالة | الملاحظة الرئيسية |
| :--- | :---: | :--- |
| نجاح الاختبارات الوظيفية | ⚠️ **جزئي** | 14 صفحة HTTP 200، و15/15 اختبار وحدة نجح عبر `tsx`، لكن `tsc --noEmit` **فشل**، وتصدير التقارير غير موصول بالواجهة، و`/alerts` بلا رابط تنقل، و`solana-devnet` أرجع `503` مرة قبل النجاح. |
| التحقق من دقة البيانات | ✅ **مُثبت** | مطابقة بيانات USDC الحية مع `solana-rpc.publicnode.com` و`api.dexscreener.com` مباشرة (ليست Mock Data). |
| عدم وجود ثغرات أمنية حرجة معروفة | ❌ **غير مستوفى** | `npm audit` رصد **7 ثغرات (1 High في `postcss`/`next@15.1.6` + 6 Moderate في `fflate`/`vinext`)**، لا يوجد `Content-Security-Policy`، ولا يوجد Per-IP Rate Limiting. |
| سلامة منهجية تقييم المخاطر | ⚠️ **جزئي** | المعادلة والأوزان والأسقف الحرجة سليمة، لكن الواجهة تستخدم **اللون الأخضر (`#34d399` / `badge-verified`)** لتصنيف `lower_risk`، و`/api/inspect` يحوّل `score: null` إلى `0`. |
| عدم وجود تكاليف غير معتمدة | ⚠️ **جزئي** | لا توجد خدمات مدفوعة مربوطة بالكود، لكن `FreeTierBudgetManager` داخل الذاكرة (per-isolate) فقط وليس عالمياً، وهناك تعديل غير محفوظ خفّض TTL للكاش. |
| سلامة اللغات الخمس | ⚠️ **غير مكتمل التحقق** | تطابق المفاتيح في `lib/i18n.ts` = **264/264 (0 مفقود، 0 فارغ)** للغات الخمس، لكن **الفحص البصري ولقطات الشاشة وRTL في المتصفح لم تُنفّذ** بسبب تعذر الاتصال بـ Chrome DevTools. |
| توفير خطة استعادة الإصدار السابق | ✅ **مُثبت** | توجد 11 نسخة محفوظة في Cloudflare Workers مع معرفات Deployment واضحة للـ Rollback. |

---

## 1. جرد الوظائف (مكتملة / جزئية / غير منفذة)

### أ) وظائف مكتملة فعليًا ومُختبرة
- **تحليل العملات (`/token/[chain]/[address]` + `/api/v1/token/...`)**: يعمل ببيانات حية حقيقية من Solana RPC + DexScreener مع Fallback إلى GeckoTerminal.
- **تحليل المحافظ (`/wallet` + `/api/v1/wallet/[chain]/[address]`)**: قراءة فقط (`getBalance`, `getTokenAccountsByOwner`, `getSignaturesForAddress`) مع إفصاح واضح عن القيود (بدون PnL تاريخي).
- **أكبر 20 حساب توكن (`/api/v1/token/.../holders` + `TokenHoldersPanel`)**: اختُبر حياً على USDC (`top1Pct: 21.15%`, `top10Pct: 39.88%`, `top20Pct: 45.43%`) مع تحذير واضح بأنها `Token Accounts` وليست محافظ مالكين فريدة.
- **اكتشاف العملات (`/discover` + `/api/v1/discovery` + `/api/v1/trending`)**: بيانات حية من GeckoTerminal (`trending`, `new_pairs`, `high_volume`) مع Fallback إلى DexScreener.
- **المقارنة (`/compare` + `/api/v1/compare`)**: مقارنة 2–5 عملات حياً بدون ترشيح استثماري.
- **قوائم المراقبة المحلية (`/watchlists`)**: حفظ محلي في `localStorage` مع تصدير JSON.
- **حالة النظام (`/status` + `/api/v1/health`)**: تعرض حالة المزودين وCircuit Breaker ونسبة الاستهلاك.
- **الصفحات التوثيقية**: `/methodology`, `/sources`, `/about`, `/privacy`, `/terms` — جميعها ترجع HTTP 200.

### ب) وظائف مكتملة جزئياً
- **تصدير التقارير (`lib/radar/reports.ts`)**: دوال `exportTokenReportJson` و`exportTokenReportCsv` و`formatShareSummary` موجودة (ومحمية ضد CSV Formula Injection)، **لكنها غير مستوردة أو موصولة بأي زر في `TokenAnalyticsClient.tsx` أو أي صفحة أخرى!**
- **التنبيهات المحلية (`/alerts`)**: الصفحة تعمل وموجودة في `sitemap.ts`، **لكن لا يوجد لها أي رابط في الهيدر أو الفوتر داخل `RadarShell.tsx`!**
- **التنقل على الهاتف (`RadarShell.tsx`)**: جميع روابط التنقل (`Radar`, `Discover`, `Compare`, `Wallets`, `Watchlists`, `Status`) تحمل `hidden md:inline-flex` ولا توجد قائمة همبرغر/Drawer للهاتف!
- **تقييم تركّز الملكية وMetadata Mutability في محرك المخاطر**: كلا البندين (`holder_concentration` وزن 15 + `metadata_mutability` وزن 5) يعودان دائماً كـ `unavailable` داخل `risk-engine.ts`، مما يجعل أقصى `dataCoverage` ممكن حالياً هو **80%** وليس 100%.

### ج) وظائف غير منفذة / غير مربوطة فعلياً
- **RugCheck API / GoPlus / CoinGecko / D1 / KV / R2**: غير مربوطة فعلياً في الكود (يوجد فقط قيد placeholder باسم `rugcheck` في `budget.ts`).
- **Per-IP Rate Limiting**: غير منفذ على أي مسار `/api/v1/*`.
- **تفعيل `HELIUS_API_KEY` في `cloudflare.config.ts`**: الكود يقرأ `HELIUS_API_KEY`، لكن `cloudflare.config.ts` يعرّف `ALCHEMY_API_KEY` فقط.

---

## 2. الأخطاء الحرجة والمشاكل المكتشفة (مرتّبة حسب الأولوية)

| الأولوية | المشكلة | الدليل / الموقع |
| :---: | :--- | :--- |
| **حرج (P0)** | نشر الإنتاج تم قبل إتمام التدقيق (100% traffic على `8f3852d4`) | `cf workers deployments list` — `2026-12-28T12:47:32Z` |
| **حرج (P0)** | ثغرة **High** في `postcss <= 8.5.22` (عبر `next@15.1.6`) + 6 ثغرات **Moderate** في `fflate` (عبر `vinext`) | `npm audit` (7 vulnerabilities, exit 1) |
| **عالٍ (P1)** | فشل فحص TypeScript `npx tsc --noEmit` (خطآن) | `.next/types/validator.ts:5` + `lib/radar/env.ts:7` (`cloudflare:workers`) |
| **عالٍ (P1)** | `/api/inspect` يحوّل `risk.score: null` إلى `0` ويصنف `insufficient_data` كـ `unlisted` | `app/api/inspect/route.ts` + اختبار `FALQ Devnet` أرجع `"score": 0` |
| **عالٍ (P1)** | استخدام اللون الأخضر (`badge-verified` / `#34d399` / `text-emerald-400`) لـ `lower_risk` مما يوحي بالأمان | `components/TokenAnalyticsClient.tsx:43,195` و`components/FalconRadar.tsx:101,134` |
| **عالٍ (P1)** | غياب `Content-Security-Policy` (CSP) وغياب Per-IP Rate Limiting | فحص Headers على `/radar` + مراجعة جميع مسارات `app/api/**` |
| **متوسط (P2)** | `FreeTierBudgetManager` داخل الذاكرة (per-isolate) وليس عالمياً، كما أن أخطاء `Devnet` تلوّث `circuit breaker` لـ `alchemy-rpc` المشترك مع `Mainnet` | `lib/radar/budget.ts` + نتيجة `/api/v1/health` بعد اختبار Devnet |
| **متوسط (P2)** | تعديلات غير محفوظة (uncommitted) خفّضت TTL للكاش (`discovery`: `180s → 60s`، `token-service`: `45s → 20s`) مما يزيد استهلاك الحصة المجانية | `git diff` على `lib/radar/discovery.ts` و`lib/radar/token-service.ts` |
| **متوسط (P2)** | غياب قائمة تنقل للهاتف في `RadarShell.tsx`، وغياب رابط `/alerts`، وعدم توصيل أزرار التصدير (`reports.ts`) بالواجهة | `components/RadarShell.tsx`, `components/TokenAnalyticsClient.tsx` |
| **منخفض (P3)** | عدم وجود سكربت `"test"` في `package.json` وفشل `node --experimental-strip-types --test` بسبب imports بلا امتداد | `website/package.json` + `tests/radar.test.ts` |
| **منخفض (P3)** | نص `cachedLabel: "Cached (30s)"` في `i18n.ts` لا يطابق TTL الفعلي (`20s` / `45s`) | `lib/i18n.ts`, `lib/radar/token-service.ts`, `app/api/inspect/route.ts` |
| **منخفض (P3)** | روابط خارجية في `FalconRadar.tsx` تستخدم `rel="noreferrer"` بدل `rel="noopener noreferrer nofollow"` | `components/FalconRadar.tsx` |

---

## 3. نتائج الاختبارات الفعلية (الأدلة)

### أ) البناء والاختبارات وفحص الكود
| الاختبار | الأمر | النتيجة الفعلية |
| :--- | :--- | :--- |
| Vinext/Vite Build | `npm run build:vinext` | **PASS** (1.13s, Exit 0) |
| Unit Tests (Radar) | `npx tsx --test tests/radar.test.ts` | **PASS** (15/15، 6 suites) |
| Unit Tests (Finance) | `node --test finance/report.test.mjs` | **PASS** (2/2) |
| Node native strip-types | `node --experimental-strip-types --test tests/radar.test.ts` | **FAIL** (extensionless imports) |
| TypeScript Check | `npx tsc --noEmit` | **FAIL** (Exit 2 — خطآن) |
| Dependency Audit | `npm audit` | **FAIL** (7 ثغرات: 1 High, 6 Moderate) |
| Lighthouse / Chrome Console | المتصفح (`browser` subagent) | **NOT RUN (Blocked)** — لا يوجد `DevToolsActivePort` لـ Chrome |

### ب) اختبار نقاط API الحية ومطابقة البيانات (على `http://localhost:4173`)
| النقطة | الحالة | الزمن | الملاحظة |
| :--- | :---: | :---: | :--- |
| `/api/v1/health` | `200` | `181ms` | يعمل ويعرض حالة المزودين |
| `/api/v1/token/solana/EPjFWd...t1v` (USDC) | `200` | `6103ms` | `supply: 7,844,693,267`، صلاحيات Circle الحقيقية (`active`) |
| `/api/v1/token/solana-devnet/C1J3ws...XMQ` (FALQ) | `503` (أول محاولة) | — | فشل RPC عابر؛ ثم نجحت عبر `/api/inspect` |
| `/api/inspect?mint=C1J3ws...XMQ&cluster=devnet` | `200` | `4616ms` | `totalSupply: 999,999,000`، `mint/freeze: revoked`، لكن **`score: 0`** |
| `/api/v1/token/solana/invalid-address` | `400` | — | رفض صحيح للمدخل غير الصالح |
| `/api/v1/token/ethereum/EPjFWd...t1v` | `400` | — | رفض صحيح للشبكة غير المدعومة |
| `/api/v1/discovery?filter=trending&limit=5` | `200` | `735ms` | بيانات حية من GeckoTerminal |
| `/api/v1/compare?addresses=USDC,wSOL` | `200` | `5361ms` | مقارنة حقيقية (`cached` + `fresh`) |
| `/api/v1/token/solana/USDC/holders` | `200` | `290ms` | أكبر 20 حساب توكن حقيقي |
| اختبار الضغط المتزامن (10× `wSOL`) | `10/10 → 200` | `658–2197ms` | Coalescing والكاش منعا استنزاف المزود (`dexscreener: 0.01%`) |

### ج) المطابقة المستقلة مع المصادر الأصلية (USDC)
- **Solana PublicNode (`getAccountInfo` مباشر):** `supply=7844693078013448`، `decimals=6`، `mintAuthority=BJE5MMbqXjVwjAF7oxwPYXnTXDyspzZyt4vwenNw5ruG`، `freezeAuthority=7dGbd2QZcCKcTndnHcTL8q7SMVXAkp688NTQYwrRCrar` — **مطابق 100%** (فارق العرض البسيط ناتج عن عمليات سك/حرق لحظية بين الاستعلامين).
- **DexScreener API مباشر:** `priceUsd=1.00071`، `liquidity=$1,834,241.86`، `dexId=raydium`، `pair=BZtgQEyS6eXUXicYPHecYQ7PybqodXQMvkjUbP4R8mUU`.

### د) فحص الصفحات والـ Headers الأمنية
- **جميع الصفحات الـ 14** (`/`, `/radar`, `/discover`, `/compare`, `/wallet`, `/watchlists`, `/alerts`, `/status`, `/methodology`, `/sources`, `/about`, `/privacy`, `/terms`, `/token/solana/USDC`) أعادت **HTTP 200**.
- **Security Headers على `/radar`:**
  - `X-Content-Type-Options: nosniff` ✅
  - `X-Frame-Options: DENY` ✅
  - `Referrer-Policy: strict-origin-when-cross-origin` ✅
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()` ✅
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains` ✅
  - `Content-Security-Policy`: **مفقود ❌**

---

## 4. تدقيق محرك المخاطر والحياد المعلوماتي

- **الأوزان (المجموع = 100):** `authorities (30)` + `contract_extensions (15)` + `holder_concentration (15)` + `liquidity (20)` + `market_age (10)` + `activity_reliability (10)`.
- **حد التغطية 60%:** منطقي لمنع إصدار رقم درجة من بيانات السلسلة فقط (`authorities` + `contract_extensions` = 45 نقطة < 60).
- **ملاحظة مهمة:** يجب توضيح للمستخدم في الواجهة أن `metadata_mutability` (5) و`holder_concentration` (15) غير داخلين في التقييم بعد، لذا الحد الأقصى الحالي للتغطية هو **80%**.
- **مبدأ الحياد وتطبيق القواعد على FALQO:** لا يوجد أي استثناء برمجي لصالح `FALQO`؛ الصياغة غير اتهامية (`anomalies.ts`) وتوضح أن الترتيب الرائج من `GeckoTerminal` غير ترويجي.
- **مطلوب تعديله:** استبدال اللون الأخضر (`badge-verified` / `text-emerald-400`) عن تصنيف `lower_risk` بلون محايد (مثل الأزرق/السماوي أو الرمادي-السماوي)، وإصلاح `score: risk.score ?? 0` في `/api/inspect`.

---

## 5. ميزانية الخدمات المجانية (المستخدمة فعلياً فقط)

| الخدمة | الاستخدام الفعلي في الكود | حدود الخطة المجانية (موثقة) | الخطر / السلوك عند التجاوز |
| :--- | :--- | :--- | :--- |
| Cloudflare Workers + Cache API | الاستضافة + L1 Cache | 100k طلب/يوم، 10ms CPU | تتوقف الطلبات مؤقتاً حتى `00:00 UTC` (لا فوترة تلقائية على Free) |
| Helius RPC | غير مضاف في `cloudflare.config.ts` | 1M رصيد/شهر، 10 RPS | يسقط تلقائياً إلى Alchemy / PublicNode |
| Alchemy RPC | مفعّل كسر `ALCHEMY_API_KEY` | 30M CU/شهر | يسقط تلقائياً إلى PublicNode |
| Solana PublicNode / Mainnet RPC | Fallback أخير | 100 طلب/10ث لكل IP | قد يرجع 429/503 |
| DexScreener API | بيانات السوق والبحث | 300 طلب/دقيقة | Fallback إلى GeckoTerminal (تحذير شروط: عدم استنساخ DexScreener) |
| GeckoTerminal Public API | Discovery + OHLCV + Fallback | ~10–30 طلب/دقيقة | Fallback للـ stale cache ثم DexScreener profiles |

> لا توجد أي مفاتيح مدفوعة أو بطاقات بنكية مطلوبة لتشغيل أي خدمة مدمجة حالياً.

---

## 6. فحص اللغات الخمس (حالة الإثبات)

- **الفحص الآلي لمفاتيح `lib/i18n.ts`:**
  - `en`: 264 مفتاح، 0 فارغ
  - `ar`: 264 مفتاح، 0 مفقود، 0 زائد، 0 فارغ
  - `zh`: 264 مفتاح، 0 مفقود، 0 زائد، 0 فارغ
  - `es`: 264 مفتاح، 0 مفقود، 0 زائد، 0 فارغ
  - `ru`: 264 مفتاح، 0 مفقود، 0 زائد، 0 فارغ
- **حفظ اللغة واتجاه RTL:** مُطبّق في `RadarShell.tsx` عبر `localStorage("falqo-lang")` و`document.documentElement.dir = getLangDir(lang)`.
- **لقطات الشاشة (Screenshots):** **غير متوفرة / لم تُلتقط** بسبب عدم اتصال Chrome DevTools في هذه البيئة (`Could not find DevToolsActivePort`). **لم يتم الادعاء بنجاح الفحص البصري أو Lighthouse.**

---

## 7. جاهزية الإنتاج وخطة التراجع (Rollback)

- **Preview URL للنسخة الحالية:** `https://8f3852d4-app.falqo.workers.dev`
- **الإصدار النشط حالياً (100%):** Version `8f3852d4-44f0-404b-97a6-6b3f9f77d239` (Deployment `fa015741-5095-46c0-bacd-69eaba4c95e9`)
- **الإصدار السابق للاستعادة (Rollback Target):** Version `032bab0f-40af-4d3b-95cd-63c9c4b06c76` (Deployment `77e345dd-974b-4d6f-ba22-86ff7c83bb4a`)
- **أمر الاستعادة اليدوي (عند موافقة المالك فقط — لم يُنفّذ):**
  ```powershell
  npx cf workers deployments create --worker-id app --versions '[{"version_id":"032bab0f-40af-4d3b-95cd-63c9c4b06c76","percentage":100}]' --message "Rollback to previous version"
  ```

---

## 8. الإجراءات المطلوبة قبل التحول إلى `GO`

1. إصلاح خطأَي `npx tsc --noEmit` وتحديث/معالجة ثغرات `npm audit` (خاصة `postcss`/`next`).
2. إزالة اللون الأخضر عن تصنيف `lower_risk` واستبداله بلون محايد، وإصلاح `score: null` في `/api/inspect`.
3. إضافة `Content-Security-Policy` مناسبة، وتفعيل Per-IP Rate Limiting بسيط، وفصل مفتاح `circuit breaker` بين `mainnet` و`devnet`.
4. إضافة `HELIUS_API_KEY: bindings.secret()` في `cloudflare.config.ts` (إن كنت ستستخدمه)، وإرجاع TTL الكاش للقيم المحافظة (`45s` / `180s`).
5. إضافة قائمة تنقل للهاتف في `RadarShell.tsx` + رابط `/alerts` + توصيل أزرار تصدير التقارير (`reports.ts`).
6. إضافة `"test": "npx tsx --test tests/radar.test.ts"` في `package.json`.
7. تفعيل Chrome Remote Debugging (أو Playwright) لإجراء الفحص البصري، اختبار RTL وتداخل النصوص، التقاط لقطات الشاشة للغات الخمس، وتشغيل Lighthouse.
