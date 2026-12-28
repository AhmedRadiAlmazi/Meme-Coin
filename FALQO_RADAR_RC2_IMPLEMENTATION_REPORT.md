# FALQO RADAR — RC2 Implementation Report

**الفرع:** `feat/radar-rc2-ux-trust`  
**Commit:** `a2465421bb9c839a85c26b115a1fdb4ecca5d861`  
**التاريخ:** 2026-12-28

---

## الملفات المعدّلة / المضافة في RC2

| الملف | نوع التغيير | الملخص |
| :--- | :---: | :--- |
| `website/lib/radar/format.ts` | جديد | دوال تنسيق بشرية موحدة: `formatCompactUsd`, `formatExactUsd`, `formatPriceUsd`, `shortenAddress`, `formatRatioPct`, `formatPairAge`, `formatHardCapLabel`, `formatCheckStatusLabel` |
| `website/components/TokenSearchAutocomplete.tsx` | جديد | بحث تلقائي بالاسم والرمز والعقد (`Debounce 320ms` + `AbortController` + نسخ العقد + عرض السيولة وحالات Loading/Empty/Error) |
| `website/lib/i18n.ts` | تعديل | إزالة كلمة "Revoked" من عناوين `mint_authority` و`freeze_authority` في اللغات `zh/es/ru` (تأكيداً لحياد العناوين في اللغات الخمس) |
| `website/components/FalconRadar.tsx` | تعديل | ربط `TokenSearchAutocomplete`، تنسيق الأرقام والأعمار والنسب، ترجمة `hardCapsApplied`، وعرض نسبة العوامل غير المفحوصة |
| `website/components/TokenAnalyticsClient.tsx` | تعديل | تنسيق الأرقام والأعمار، عرض الحالة الفعلية لكل مؤشر عبر `formatCheckStatusLabel`، وتوضيح النسبة غير المقيّمة بجوار الدرجة |
| `website/components/ComparePageClient.tsx` | تعديل | ربط `TokenSearchAutocomplete` داخل المقارنة واستخدام `formatCompactUsd` |
| `website/components/RadarPageClient.tsx` | تعديل | توحيد الصفحة على `RadarShell` لتوحيد الهيدر والفوتر وقائمة الهاتف عبر كامل المنصة |
| `website/components/AlertsPageClient.tsx` | تعديل | إضافة تنويه واضح بأن التنبيهات المحلية تعمل عند الطلب يدوياً فقط ولا تعمل في الخلفية |
| `website/tests/radar.test.ts` | تعديل | إضافة مجموعة اختبارات `RC2 human-readable formatters` (إجمالي الاختبارات الآن **23/23**) |
