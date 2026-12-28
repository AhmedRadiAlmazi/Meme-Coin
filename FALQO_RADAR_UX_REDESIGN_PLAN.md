# FALQO Radar (`عين الصقر`) — UX Audit, Redesign Architecture & Preview Plan

**تاريخ التحليل:** 2026-12-28  
**النطاق:** `https://app.falqo.workers.dev/` + الكود المصدري في `d:\Meme Coin\falqo-coin\website\`  
**الحالة:** **المرحلة الأولى (تحليل + تصميم + خطة)** — بانتظار اعتماد التصميم قبل تعديل الواجهة أو إنشاء نسخة Preview (بدون نشر على Production).

---

## 1. تحليل تجربة المستخدم الحالية والمشكلات المؤكّدة (UX & Consistency Audit)

### 1.1 مشكلات حرجة (تؤثر على صحة الفهم والثقة)

| # | المشكلة | الدليل / الموقع الفعلي في الكود | الأثر على المستخدم | الحل المقترح |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **تناقض عناوين فحوصات الصلاحيات (`Revoked` ثابتة)** | `website/lib/i18n.ts:281-282` (`"Mint Authority Revoked"`, `"Freeze Authority Revoked"`) و`628-629` (`"إلغاء صلاحية الإصدار"`, `"إلغاء صلاحية التجميد"`) | تظهر عبارة **"Revoked / ملغاة"** في `/radar` حتى عندما تكون الصلاحية **نشطة (`Active`)** بنتيجة `0/15` و`0/10`! | تحويل العناوين إلى أسماء محايدة (`Mint Authority` / `Freeze Authority`) وعرض **شارة حالة ديناميكية صريحة**: `Active` / `Revoked` / `Unknown` / `Unavailable` / `Not Applicable` في `/radar` و`/token/...` والتقارير والـ API |
| **2** | **فشل الرسم البياني التاريخي (`OHLCV`) لـ `USDC`** | **تم التحقق حياً:** يمرر `/chart` عنوان زوج `DexScreener` (`BZtgQEy...`) مباشرة إلى `GeckoTerminal`، الذي يرجع خطأ بينما يعيد `GET /networks/solana/tokens/{mint}/pools?page=1` في `GeckoTerminal` مسبحاً فعّالاً (`7KNeoo9...`) بشموع `OHLCV` حقيقية! | يرى المستخدم رسالة «الشموع غير متوفرة» حتى لأشهر عملة على Solana | عند فشل `pairAddress` في `GeckoTerminal`، نفّذ Fallback تلقائي عبر `/tokens/{mint}/pools?page=1` مع اختيار المسبح الأعلى سيولة **مع إسناد اسم المسبح/المصدر** وزر **إعادة المحاولة** |
| **3** | **عرض رموز تقنية خام في شريط المخاطر** | `website/components/TokenAnalyticsClient.tsx:551-554` يعرض `data.risk.hardCapsApplied.join(", ")` مباشرة (`active_mint_authority`) | غير مفهومة للمبتدئين وتظهر بالإنجليزية فقط حتى عند اختيار العربية | ترجمة جميع رموز `hardCapsApplied` إلى رسائل واضحة باللغات الخمس (`EN/AR/ZH/ES/RU`) مع إبقاء الرمز التقني داخل تفاصيل قابلة للتوسيع للمحترفين |
| **4** | **التباس درجة `100/100` مع تغطية `68%` (مثل `wSOL`)** | `risk-engine.ts` يطبع `earned / available * 100` عند `coverage >= 0.60` | قد يُساء فهم `100/100` كضمان أمان كامل رغم غياب 32% من الفحوصات (`holder_concentration`, `metadata_mutability`) | إعادة تسمية المقياس إلى **«درجة المؤشرات المفحوصة» (`Checked Indicators Score`)** وعرض **`100/100 · تغطية 68%`** مع قائمة صريحة بالبنود غير المفحوصة |

### 1.2 مشكلات متوسطة (التنقل، اللغات، تنسيق البيانات)

| # | المشكلة | الأثر | الحل المقترح |
| :---: | :--- | :--- | :--- |
| **5** | **خلط بصري بين الموقع التعريفي (`FALQO Coin`) ومنصة `FALQO Radar`** | يشعر الزائر أن الرادار أداة ثانوية تابعة لعملة ميم لا منصة تحليل مستقلة | فصل التجربة عبر `RadarAppShell` (Sidebar + Global Search Bar + Active Route + Mobile Drawer) مع إبقاء رابط هادئ للعودة إلى موقع `FALQO Coin` |
| **6** | **البحث الحالي مقتصر على عنوان `Mint` في `/radar` و`/compare`** | يصعب على المبتدئ البحث باسم العملة أو الرمز | بناء **شريط بحث عالمي موحّد** في أعلى جميع صفحات Radar يدعم الاسم/الرمز/`Mint`/`Pair` مع `Debounce (300ms)` + `Cache` + `Deduplication` وعرض الشعار والشبكة والعنوان المختصر لتمييز النسخ المقلدة |
| **7** | **انقلاب `$USDC` إلى `USDC$` واستخدام `monospace` في العربية** | يضعف الاحترافية البصرية في RTL | إنشاء مكون `<TokenTicker symbol="USDC" />` (`<bdi dir="ltr">$USDC</bdi>`) ومنع `font-mono` عن النصوص العربية تماماً |
| **8** | **غياب منسّق موحّد للأرقام والأسعار الصغيرة** | احتمال ظهور أسعار مثل `$0.00000000` أو أرقام طويلة مزعجة في الجداول | إنشاء `lib/radar/format.ts` (Compact `$1.2B` مع tooltip/title للقيمة الكاملة، ودعم `sub-zero` للأسعار الصغيرة جداً دون تقريبها لصفر، وتنسيق موحّد لعمر الزوج والتاريخ) |
| **9** | **غياب إعادة التنظيم بالتبويبات في `/token/...`** | صفحة طويلة تتطلب تمريراً مستمراً للوصول إلى الحاملين أو المصادر | تقسيم الصفحة إلى تبويبات واضحة: **Overview**، **Security**، **Holders** (lazy)، **Liquidity**، **Trading Activity**، **Data Sources** |
| **10** | **قوائم المراقبة (`/watchlists`) والمقارنة (`/compare`) لا تدعمان البحث بالاسم** | تتطلب لصق عنوان `Mint` يدوياً | إعادة استخدام مكون `GlobalTokenSearch` داخل `/compare` و`/watchlists` |

---

## 2. التصميم المقترح وهندسة تجربة المستخدم (Proposed Design)

### 2.1 فصل التجربة البصرية (FALQO Coin vs FALQO Radar)
- **FALQO Coin (`/`):** يبقى موقعاً تعريفياً هادئاً للعملة، القصة، خارطة الطريق، والمجتمع — بدون تعديل أو كسر روابطه.
- **FALQO Radar (`/radar`, `/discover`, `/compare`, `/watchlists`, `/alerts`, `/wallet`, `/token/...`, `/status`, `/methodology`, `/sources`):**
  - يمتلك **App Shell مستقل** (`Sidebar` للكمبيوتر بعرض `240px` + `Mobile Bottom/Drawer Nav` للهاتف + `Top Bar` موحّد يحوي **البحث العالمي** ومختار **الـ 5 لغات**).
  - **أسلوب بصري أكثر هدوءاً واحترافية:** تقليل التوهج والزخارف والبطاقات المتداخلة، زيادة وضوح الجداول وتباين النصوص، استخدام ألوان FALQO الأساسية باعتدال (`#080D19` خلفية، `#111A2E` أسطح، `#00C8E5` للتركيز النشط، `#F4C44E` لعلامة FALQO فقط).

### 2.2 هيكل التنقل الموحّد (Sidebar)
1. **الرئيسية / Radar Home** (`/radar`) — بحث مركزي + آخر العملات المشاهدة محلياً + مختصر المراقبة + نظرة سوقية مختصرة + شرح 3 خطوات للمبتدئ.
2. **اكتشاف العملات / Discover** (`/discover`) — بحث، فرز، فلاتر السيولة والحجم وعمر الزوج، شعارات، إضافة سريعة للمراقبة، Pagination.
3. **مقارنة / Compare** (`/compare`) — بحث بالاسم/الرمز + مقارنة 2–5 عملات + حفظ الحالة محلياً.
4. **المحافظ / Wallets** (`/wallet`) — بحث/تحليل عناوين عامة بدون ربط محفظة.
5. **المراقبة / Watchlists** (`/watchlists`) — قوائم متعددة محفوظة على الجهاز + أسعار محدثة عند الطلب + فرز + استيراد/تصدير.
6. **التنبيهات / Alerts** (`/alerts`) — تنبيهات محلية عند الطلب.
7. **حالة النظام / Status** (`/status`) & **منهجية المخاطر / Methodology** (`/methodology`) & **المصادر / Sources** (`/sources`).
8. رابط منفصل أسفل الـ Sidebar: **موقع مشروع FALQO ←** (`/`).

### 2.3 تنظيم صفحة تحليل العملة (`/token/[chain]/[address]`)
- **شريط ملخص علوي ثابت بصرياً:** الشعار، الاسم، `<bdi dir="ltr">$SYMBOL</bdi>`، الشبكة، العنوان المختصر + نسخ، السعر، درجة المؤشرات المفحوصة + التغطية + الثقة، أزرار **مراقبة / مقارنة / تصدير / مشاركة**.
- **التبويبات:**
  - `Overview`: البطاقة السوقية + الرسم البياني (`OHLCV`) + بطاقة التحقق من النسخ المقلّدة + ملخص المخاطر.
  - `Security`: الصلاحيات بحالات ديناميكية واضحة (`Active` / `Revoked` / `Unknown` / `Unavailable` / `N/A`) + امتدادات `Token-2022` + أسباب التقييم المترجمة.
  - `Holders` *(Lazy)*: أكبر 20 حساب توكن + تمييز `Token Accounts` عن المالكين الفريدين.
  - `Liquidity`: نسبة السيولة، العمق، عمر الزوج، الفرق بين `Market Cap` و`FDV` و`Pair Liquidity`.
  - `Trading Activity`: عدد الشراء/البيع 24س + مؤشرات النشاط غير المعتاد غير الاتهامية.
  - `Data Sources`: جميع المصادر، وقت الجلب، حالة الكاش/Stale، وحدود التحليل.

---

## 3. خطة التنفيذ المرحلية (Preview First — Zero Production Changes)

| المرحلة | النطاق | الملفات الرئيسية | التكلفة |
| :---: | :--- | :--- | :---: |
| **Step 1 — Core Fixes & Formatters** | إصلاح تناقض `Revoked/Active`، إصلاح `USDC OHLCV` عبر `GeckoTerminal /tokens/{mint}/pools` fallback، ترجمة `hardCapsApplied`، منسّق الأرقام/الأسعار `lib/radar/format.ts`، ومكوّن `<TokenTicker />` للغات الخمس | `lib/i18n.ts`, `lib/radar/discovery.ts`, `app/api/v1/token/.../chart/route.ts`, `lib/radar/format.ts`, `components/FalconRadar.tsx` | \$0 |
| **Step 2 — Unified Radar App Shell & Global Search** | بناء `RadarShell` بـ Sidebar + Mobile Drawer + Topbar Search (`Debounce 300ms` + Dedupe + Cache) + استمرارية اللغة في كل المسارات | `components/RadarShell.tsx`, `components/GlobalTokenSearch.tsx` | \$0 |
| **Step 3 — Page Redesigns** | إعادة تنظيم `/radar` (نقطة الدخول + المشاهدة مؤخراً)، `/token/...` (6 تبويبات واضحة)، `/discover` (فرز + فلاتر + شعارات + Pagination)، `/compare` (بحث بالاسم + حفظ محلي)، `/watchlists` (بحث + فرز + عرض الأسعار عند الطلب) | `TokenAnalyticsClient.tsx`, `DiscoverPageClient.tsx`, `ComparePageClient.tsx`, `WatchlistsPageClient.tsx`, `RadarPageClient.tsx` | \$0 |
| **Step 4 — Playwright E2E UX & Preview Verification** | اختبار المهام الـ 11 كاملةً على كمبيوتر + هاتف + اللغات الـ 5 (`EN/AR/ZH/ES/RU`) + لقطات `Before/After` + تقرير قبول Preview قبل أي طلب نشر إلى Production | `tests/e2e/` + تقرير `Preview` | \$0 |

---

## 4. قرارات مطلوبة قبل البدء بالتنفيذ

1. هل تعتمد هذا التصميم وهيكل التنقل (**Sidebar مستقلة لـ Radar** + **6 تبويبات في صفحة العملة** + **بحث عالمي علوي**)?
2. هل تعتمد إعادة تسمية `Risk Score` إلى **«درجة المؤشرات المفحوصة» (`Checked Indicators Score`)** مع إظهار **نسبة التغطية** بجانبها دائماً (لحسم حالة `wSOL 100/100 · تغطية 68%`)?
3. هل أبدأ فوراً بتنفيذ **Step 1 → Step 4** على **نسخة Preview محلية** وإعداد تقرير الاختبارات قبل أي رفع إلى `Production`؟
