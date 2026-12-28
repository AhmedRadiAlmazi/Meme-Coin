# FALQO (`$FALQ`) — Actual Test Report

**تاريخ التنفيذ:** 2026-12-26  
**القاعدة:** لا يُسجّل أي اختبار كناجح إلا بعد تنفيذه فعلياً والتحقق من نتيجته.

---

## 1. الاختبارات المنفّذة والناجحة

| المجموعة | الأمر المنفّذ | النتيجة | التفاصيل |
| :--- | :--- | :--- | :--- |
| **فحص أنواع TypeScript (`token/`)** | `npm run build` (`tsc --noEmit`) | ✅ **PASS** | Exit code `0`، بدون أخطاء |
| **اختبارات الوحدة والأمان (`token/`)** | `npm test` (`tsx --test tests/**/*.test.ts`) | ✅ **PASS (11/11)** | افتراض `devnet`، حارس `CONFIRM_MAINNET=YES`، رفض الشبكات المجهولة، دقة `BigInt` لمليار عملة و6 خانات، توزيع 80/10/5/5، رفض المدخلات الخاطئة/العشرية/السالبة، فحص حدود الاسم/الرمز/Decimals، فحص `PublicKey`، كشف روابط `example.com`، فحص كفاية الرصيد، روابط Solscan |
| **اختبارات دفتر المالية (`finance/`)** | `node --test report.test.mjs` | ✅ **PASS (2/2)** | الفصل الصارم بين PnL المحقق وغير المحقق، ورفض القيم السالبة أو الفئات الوهمية (`market_cap_fake`) |
| **بناء إنتاج الموقع (`website/`)** | `npm run build` (`next build`) | ✅ **PASS** | Next.js `15.5.31`، Exit code `0`، `/` (`9.15 kB`)، `/api/token-stats` (dynamic)، بدون أخطاء TypeScript أو Lint |
| **فحص الثغرات (`token/`)** | `npm audit --json` | ⚠️ **مُوثّق** | `0 Critical`, `3 High` (تبعية `bigint-buffer` داخل `@solana/spl-token`، لا يُنصح بالـ `--force` لأنها ترجع لـ `0.1.8`), `9 Moderate` |

---

## 2. الاختبارات التي لم تُنفّذ فعلياً بعد (بأمانة)

| الاختبار | الحالة | السبب / المطلوب |
| :--- | :--- | :--- |
| **دورة `Solana Devnet` الحية** | ⏳ لم تُنفّذ | تتطلب توليد محفظة Devnet وتمويلها عبر `npm run airdrop` أو `https://faucet.solana.com` ثم تشغيل `create-token` → `mint-supply` → `create-metadata` → `distribute` → `burn-tokens` → `revoke-authority` → `verify-token -- --strict` |
| **معاينة متصفح حقيقية ولقطات شاشة** | ⏳ لم تُنفّذ | تم التحقق من نجاح `next build` فقط؛ لم يُشغّل خادم محلي وتُلتقط لقطات شاشة بعد |
| **اختبار انقطاع `DexScreener` الحي بعد الإطلاق** | ⏳ لم تُختبر حياً | الكود يحتوي `Promise.allSettled` ومهلة `6s` وتخزين مؤقت `60s`، ولم يُختبر مقابل عنوان `Mainnet` حي لأن العملة لم تُطلق بعد |
| **فحص تاريخ Git** | ℹ️ غير منطبق | المجلد ليس مستودع Git بعد |
