# FALQO Radar (`عين الصقر`) — Security Model & Threat Analysis (Phase 0)

**الغرض:** حماية المستخدمين والمنصة وحصص الاستخدام المجانية ضمن نموذج **Read-Only Zero-Wallet**.

---

## 1. نموذج التهديدات وضوابط الحماية

| التهديد | مستوى الخطر | الضابط الأمني المعتمد |
| :--- | :---: | :--- |
| **حقن المدخلات / عناوين غير صالحة** | عالية | تحقق Regex صارم + `allowlist` للشبكة (`chain`) + رفض الطلب مبكراً بـ `400` قبل لمس الكاش أو RPC |
| **XSS عبر ميتاداتا العملات** | عالية | اعتبار الاسم، الرمز، الشعار، الروابط، الوصف **مدخلات خارجية غير موثوقة**؛ منع `dangerouslySetInnerHTML`؛ عرض النصوص عبر React escaping فقط |
| **روابط خارجية خبيثة / Phishing** | عالية | التحقق من أن أي رابط قادم من مزود خارجي يبدأ بـ `https://` وضمن قائمة دومينات مسموحة أو عرضه كرابط خارجي محذَّر (`rel="noopener noreferrer nofollow"`) |
| **SSRF / Open Proxy** | عالية | يمنع الخادم جلب أي URL يمرره المستخدم (مثل `metadata URI` عشوائي أو `logo URL`). جميع الاستدعاءات تذهب فقط لقائمة مزودين ثابتة (`allowlist`) |
| **SQL Injection (D1)** | عالية | استخدام Prepared Statements (`db.prepare(...).bind(...)`) حصراً؛ منع بناء الاستعلامات بـ string concatenation |
| **Denial-of-Wallet / استنزاف الحصة المجانية** | حرجة | `Free-Tier Budget Manager` + `Rate Limiting` لكل IP + `Request Coalescing` + `Cache API` + تفعيل **Cloudflare Turnstile** على البحث الكثيف عند رصد ضغط آلي |
| **Cache Poisoning** | متوسطة | تطبيع مفتاح الكاش ليحوي فقط `(version, chain, normalized_address, endpoint)` وتجاهل جميع query params العشوائية |
| **تسريب المفاتيح السرية** | حرجة | جميع مفاتيح API (`HELIUS_API_KEY`, `ALCHEMY_API_KEY`, `GOPLUS_API_KEY`) تُخزَّن حصراً في **Cloudflare Worker Secrets** ولا تُستخدم أبداً بلاحقة `NEXT_PUBLIC_` ولا تُطبع في Logs |
| **تسريب تفاصيل الأخطاء الداخلية** | منخفضة–متوسطة | عدم إرسال `err.message` أو `stack trace` للعميل (معالجة الخلل المكتشف في `/api/token-stats`) |
| **هندسة اجتماعية / طلب محفظة** | حرجة | المنصة لا تطلب `Connect Wallet` ولا `Sign` ولا `Seed Phrase` تحت أي ظرف |

---

## 2. رؤوس الحماية الأمنية المطلوبة (`Security Headers`)

تُضاف عبر `next.config.mjs` أو Worker Middleware في المرحلة 1:
- `Content-Security-Policy`: تقييد `default-src 'self'`, `script-src 'self'`, `connect-src 'self'`, `img-src 'self' data: https:`, `frame-ancestors 'none'`, `base-uri 'self'`, `object-src 'none'`.
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), wallet=()`
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`

---

## 3. سياسة CORS والـ Bots
- **CORS:** قصر `/api/v1/*` على النطاق الرسمي للموقع (مع السماح بـ `localhost` في بيئة التطوير فقط). لا يُفتح `*` حتى لا تستنزف مواقع أخرى حصتنا المجانية.
- **حماية الروبوتات:** تطبيق حدود معدّل متدرجة على الحافة، وتفعيل Cloudflare Turnstile المجاني إذا تجاوز الطلب غير المخبأ عتبة محددة.

---

## 4. فحص الاعتماديات (Dependency Hygiene)
- تشغيل `npm audit` دورياً قبل كل إطلاق.
- تثبيت الإصدارات عبر `package-lock.json` وعدم إضافة مكتبات خارجية ثقيلة أو غير موثوقة بدون مراجعة الترخيص (`MIT` / `Apache-2.0`).
