# FALQO RADAR — RC2 Security Report

**الفرع:** `feat/radar-rc2-ux-trust`  
**Commit:** `a2465421bb9c839a85c26b115a1fdb4ecca5d861`  
**التاريخ:** 2026-12-28

---

## 1. ملخص الضوابط الأمنية النشطة في RC2
- **Security Headers + `Content-Security-Policy-Report-Only`** مطبّقة في `website/middleware.ts` على جميع المسارات (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).
- **Rate Limiting:** Per-client sliding window (hashed IP) في `middleware.ts` (لا يحفظ عناوين IP الخام).
- **فصل الشبكات والحصص:** `FreeTierBudgetManager` يطبق `Global Budget` مشتركاً بين Mainnet/Devnet + `Network Circuit Breaker` معزولاً لكل `(provider, chain)` + `Credit Weighting`.
- **تطهير الروابط والمدخلات:** الحفاظ على حساسية حالة الأحرف لعناوين Solana (`base58`)، وتطهير الروابط الخارجية والصور بـ allowlists، وحماية CSV Formula Injection في `reports.ts`.
- **لا أسرار مكشوفة في الواجهة الأمامية:** جميع المفاتيح الاختيارية تُقرأ خادمياً عبر `getRuntimeSecret`.

## 2. القيود والمخاطر المتبقية (بشفافية تامة)
| البند | الحالة | التوضيح |
| :--- | :---: | :--- |
| `postcss@8.4.31` (داخل `next@15.5.31`) | مقبول مؤقتاً (Preview) | غير موجود في حزمة Cloudflare Worker (`POSTCSS_STRING_REFS=0`) ويعمل في البناء فقط، لكن غياب المراجع ليس إثباتاً مطلقاً لانعدام المخاطر؛ يُراجع عند توفر توافق آمن بين `next@16` و`vinext`. |
| `CSP Report-Only` | قيد الاختبار | لا يمنع المخالفات فعلياً بعد؛ يُحوَّل إلى Enforcing بعد إتمام الفحص البصري في Playwright على Preview. |
| عدادات Isolate | قيد معماري مجاني | على خطة Cloudflare Workers Free (بدون Durable Objects)، العدادات داخل الذاكرة ليست عالمية عبر جميع الـ Isolates. |
| **رفع Cloudflare Preview (RC2)** | **محجوب مؤقتاً بـ 401** | انتهت صلاحية جلسة `cf` (`Authentication error [code: 10000]`) بعد رفع الملفات الثابتة؛ يلزم تشغيل `cf auth login` من قِبل المالك لإتمام إنشاء نسخة المعاينة. |
