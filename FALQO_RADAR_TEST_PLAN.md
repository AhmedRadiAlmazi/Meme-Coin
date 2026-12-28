# FALQO Radar (`عين الصقر`) — Test Plan & QA Strategy (Phase 0)

**الهدف:** ضمان صحة البيانات، شفافية المخاطر، أمان APIs، وصمود النظام ضمن حدود الخطة المجانية — **دون استخدام بيانات وهمية لإثبات نجاح الاختبارات**.

---

## 1. طبقات الاختبارات

| النوع | الأداة المقترحة | النطاق |
| :--- | :--- | :--- |
| **Unit Tests** | `node:test` أو `vitest` | `Risk Engine`, `Address Validators`, `Token-2022 Parser`, `Budget Manager`, `Circuit Breaker`, `URL Sanitizer` |
| **Integration Tests** | Mocked providers + local Worker | `/api/v1/*`, `L1 Cache API`, `D1` migrations & queries, `Failover (Helius -> Alchemy)` |
| **API Contract Tests** | JSON Schema / Zod validator | التحقق من الغلاف الموحد (`ok`, `chain`, `data`, `meta`, `errors`) والتوافق الخلفي لـ `/api/inspect` |
| **Security Tests** | اختبارات آلية + مراجعة يدوية | حقن عناوين/SQL، XSS في ميتاداتا، SSRF، Rate Limits، عدم تسريب الأسرار أو `err.message` |
| **Accessibility Tests** | Lighthouse / axe + Keyboard check | `WCAG 2.2 AA`، تباين الألوان، `RTL`/`LTR`، `focus-visible`، `prefers-reduced-motion` |
| **Mobile & Perf Tests** | Chrome DevTools (3G + CPU 4x slowdown) | سرعة تحميل صفحة `/token/...`، تمرير الجداول، استجابة الرسوم البيانية |
| **Load Tests (Phase 6)** | `autocannon` / `k6` (على بيئة محلية/staging فقط!) | قياس نسبة Cache Hit وزمن الاستجابة واستهلاك الموارد عند محاكاة `100 / 1k / 10k DAU` |

---

## 2. مصفوفة السيناريوهات الإلزامية

| # | السيناريو | السلوك المتوقع |
| :--- | :--- | :--- |
| 1 | عنوان Solana غير صالح (`abc`, طول خاطئ، أحرف غير Base58) | `400 INVALID_ADDRESS` بدون استدعاء الكاش أو RPC |
| 2 | عملة غير موجودة على السلسلة | `foundOnChain: false`، حالة `insufficient_data`، رسالة واضحة |
| 3 | عملة موجودة على `Devnet` فقط | عرض الصلاحيات والمعروض مع `Data Coverage < 0.60` → `insufficient_data` |
| 4 | عملة بدون سيولة أو بدون أزواج DEX | فصل `market: null` وعدم إعطاء نقاط سيولة/عمر مجانية |
| 5 | `Token-2022` مع `PermanentDelegate` أو `TransferFee` | رصد الامتداد وتطبيق السقف الحرج (`hard cap`) وشرح الأثر |
| 6 | فشل RPC الأساسي (`Helius 500/429/timeout`) | تحويل تلقائي إلى `Alchemy` مع تسجيل الخطأ وزيادة عداد `Circuit Breaker` |
| 7 | فشل جميع المزودين مع وجود كاش `D1` | إرجاع اللقطة القديمة مع `stale: true` و`warnings[]` ووقت جلبها الفعلي |
| 8 | فشل جميع المزودين دون أي كاش | `503 PROVIDER_UNAVAILABLE` برسالة آمنة (دون `stack trace`) |
| 9 | بيانات متناقضة بين مصدرين | خفض `dataConfidence` وإضافة تحذير واضح يعرض المصدرين |
| 10 | استنزاف الحصة اليومية (`Budget Hard Cap`) | دخول وضع القراءة من الكاش فقط وعدم الترقية تلقائياً |
| 11 | ميتاداتا تحتوي `<script>alert(1)</script>` أو رابط `javascript:` | تعقيم كامل / نص عادي ورفض أي رابط غير `https://` |
| 12 | طلب `compare` بأكثر من 5 عملات أو أقل من 2 | رفض `400 INVALID_INPUT` لمنع تضخيم الطلبات |
| 13 | طلبات متزامنة (20 طلباً لنفس `mint` في نفس اللحظة) | إرسال طلب **واحد فقط** للمزود الخارجي بفضل `Request Coalescing` |
| 14 | اختبار اللغة العربية (`RTL`) مع عنوان `Base58` وسعر `$0.00012` | اتجاه الواجهة `RTL` واتجاه العنوان والسعر `LTR` معزول (`unicode-bidi: isolate`) |

---

## 3. سياسة بيانات الاختبار
- تُوضع Fixtures في مجلد `website/tests/fixtures/` مفصولة تماماً عن كود الإنتاج.
- يتم التحقق من صحة `FALQO` و`USDC` و`wSOL` الحقيقية فقط عبر اختبارات Smoke يدوية موثقة التاريخ عند الجاهزية.
