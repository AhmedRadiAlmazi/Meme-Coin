# FALQO Radar (`عين الصقر`) — Implementation Roadmap (Phase 0 -> Phase 6)

**القاعدة:** لا تبدأ المرحلة 1 إلا بعد موافقة صريحة على مخرجات المرحلة صفر.

---

## ترتيب الأولويات العام

- **P0 (أساسية وضرورية):** تحليل العملة (`Solana SPL/Token-2022`)، بيانات السوق، فحص الصلاحيات، محرك المخاطر الشفاف، الكاش الموزّع (`Cache API + D1`)، `Budget Manager`، `/status`، صفحات الشفافية، EN/AR.
- **P1 (مرتفعة القيمة):** اكتشاف العملات الجديدة والرائجة، الرسوم البيانية التفاعلية (`OHLCV`)، مقارنة العملات، قوائم المراقبة المحلية، `Top 20 Holders`، اللغات الثلاث الإضافية.
- **P2 (تطويرية):** تحليل المحافظ (`/wallet`)، متابعة المحافظ الكبيرة (`Whale Tracker` عند الطلب)، اكتشاف النشاط غير المعتاد، تقارير `PDF/CSV/JSON`، التنبيهات المحلية.
- **P3 (مستقبلية):** شبكات أخرى (`Ethereum`, `BSC`, `Base`, `Polygon`, `Arbitrum`, `Avalanche`, `TON`)، المزامنة السحابية، تنبيهات `Push/Telegram` الدورية.

---

## جدول المراحل التفصيلي

| المرحلة | النطاق | المخرجات الرئيسية | معيار الانتقال (Exit Gate) | التكلفة |
| :--- | :--- | :--- | :--- | :---: |
| **Phase 0** *(مكتملة الآن)* | التدقيق ودراسة الجدوى | 13 وثيقة معمارية ومالية وأمنية | موافقة المستخدم على المعمارية وخطة Phase 1 | \$0 |
| **Phase 1** *(Core Radar MVP)* | `Solana` (`SPL` + `Token-2022`) | - `BlockchainAdapter` + `SolanaAdapter`<br>- `Helius -> Alchemy -> Public RPC` failover<br>- `Cache API` + `D1` + `Budget Manager`<br>- `/api/v1/*` + الحفاظ على `/api/inspect`<br>- `/token/[chain]/[address]`<br>- `Risk Engine v1.0` (فصل `Coverage`/`Confidence`)<br>- `/status` + `/methodology` + `/sources` + `/about` + `/privacy` + `/terms`<br>- تفعيل `observability` في `cloudflare.config.ts`<br>- Security Headers + إصلاح تسريب `err.message`<br>- اختبارات وحدة وتكامل للـ API | نجاح اختبارات الوحدة والأمان والبناء (`vite build`) والتحقق المحلي قبل أي نشر للإنتاج | \$0 |
| **Phase 2** *(Market Discovery)* | الاكتشاف والرسوم والمقارنة | - `/discover` (`New Pairs`, `Trending`, `High Volume`)<br>- `GeckoTerminal OHLCV` + `Lightweight Charts`<br>- `/compare` (2–5 عملات)<br>- `/watchlists` (محلية)<br>- إضافة `zh-CN`, `es`, `ru` | مراجعة كاش `GeckoTerminal` (10 req/min) وعدم كسر حدود الحصة | \$0 |
| **Phase 3** *(On-Chain Intelligence)* | تحليل الحاملين والمحافظ | - `Top 20 Holders` (`getTokenLargestAccounts`) مع تمييز `Token Accounts`<br>- `/wallet/[chain]/[address]` (أرصدة + معاملات أخيرة)<br>- قواعد `Anomaly Detection` غير الاتهامية | التحقق من استهلاك Helius (`<23k credits/day` عند 1k DAU) | \$0 |
| **Phase 4** *(Community & Alerts)* | التقارير والتنبيهات المحلية | - تصدير `PDF/CSV/JSON` داخل المتصفح<br>- روابط مشاركة + `OG Meta`<br>- تنبيهات محلية داخل المتصفح | تأكيد صفر حمل خادمي إضافي لتوليد الملفات | \$0 |
| **Phase 5** *(Multi-Chain)* | شبكات إضافية | - دراسة جدوى منفصلة لكل شبكة (`Base`/`Ethereum`/`BSC`/`TON`...)<br>- `EvmAdapter` باستخدام Alchemy/GoPlus | **لا تُفعَّل أي شبكة** إلا بعد ثبوت جدواها مجاناً | \$0–مدفوع |
| **Phase 6** *(Production Hardening)* | جاهزية الإنتاج والتوسع | - اختبارات تحمل (`k6`/`autocannon`)<br>- تدقيق أمني نهائي + `WCAG 2.2 AA`<br>- قياسات فعلية عند `100 / 1k / 10k DAU` | قرار موثق بحد الترقية المستقبلي (عند >10k DAU) | \$0 |

---

## نقاط القرار المطلوب موافقة المستخدم عليها قبل بدء Phase 1

1. اعتماد المعمارية المقترحة (`Cache API` + `D1` + `KV` محدود + `Helius` أساسي + `Alchemy` احتياطي + `DexScreener`/`GeckoTerminal`).
2. الموافقة على إنشاء حسابات **مجانية بدون بطاقة بنكية** لـ `Helius` و`Alchemy` (وإدخال مفاتيحها لاحقاً في Cloudflare Secrets).
3. اعتماد `FALQO_RISK_SCORING_METHODOLOGY.md` (أوزان الفئات وقواعد السقف الحرج وفصل `Data Coverage`).
4. تأكيد إبقاء اسم `FALQO Radar | عين الصقر` وشعاره `See Beyond the Hype. | شاهد ما وراء الضجيج.` كمنتج مستقل.
