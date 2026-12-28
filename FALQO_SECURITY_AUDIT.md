# FALQO (`$FALQ`) — Security Audit Report

**تاريخ التدقيق:** 2026-12-26 | **النطاق:** `token/`, `finance/`, `website/`

## 1. ملخص الضوابط الأمنية المطبّقة
| الضابط | الحالة | الدليل |
| :--- | :--- | :--- |
| حماية `.env` والمفاتيح الخاصة | ✅ مطبّق | `.gitignore` يمنع `.env`, `*keypair*.json`, `wallet*.json`, `token/.state/` |
| منع التشغيل العرضي على `Mainnet` | ✅ مطبّق | `token/src/config.ts` يرفض `mainnet-beta` دون `CONFIRM_MAINNET=YES` (مختبر آلياً) |
| منع الإنشاء المكرر للعملة | ✅ مطبّق | `token/src/create-token.ts` يمنع الكتابة فوق `mintAddress` دون `--force` |
| منع الإصدار المكرر (`Double Mint`) | ✅ مطبّق | `token/src/mint-supply.ts` يرفض الإصدار إذا كان `supply > 0n` أو الصلاحية ملغاة |
| حسابات `BigInt` الدقيقة | ✅ مطبّق | `parsePositiveWholeBigInt`, `toRawAmount`, `calculateAllocation` بدون أعداد عشرية عائمة |
| التحقق على السلسلة بعد كل عملية | ✅ مطبّق | إعادة قراءة `getMint` / `getAccount` / `fetchMetadataFromSeeds` بعد التنفيذ |
| منع بيانات تداول مضللة | ✅ مطبّق | الموقع يبدأ بحالة `pre_launch` ويعطل زر الشراء حتى ضبط `NEXT_PUBLIC_FALQO_MINT` |
| فحص تاريخ Git | ℹ️ غير منطبق | المجلد ليس مستودع Git بعد؛ لا يوجد تاريخ التزامات يحتوي أسراراً |

## 2. الثغرات المتبقية (المعروفة)
1. **ثغرات اعتماديات `token/` (`npm audit`):**
   - `Critical`: **0**
   - `High`: **3** (`bigint-buffer` ← `@solana/buffer-layout-utils` ← `@solana/spl-token`). تنبيه معروف في تبعية Solana الرسمية؛ لا يُنصح بـ `npm audit fix --force` لأنه يرجع `@solana/spl-token` إلى إصدار `0.1.8` مكسور التوافق.
   - `Moderate`: **9** (`uuid`, `stream-json`, `jayson` ← `@solana/web3.js` ← `@metaplex-foundation/umi-*`).
2. **لا يوجد مستودع `Git` مهيأ بعد:** يُنصح بتشغيل `git init` بعد مراجعة `.gitignore` يدوياً.
3. **اختبار إلغاء الصلاحيات على `Devnet` الحي:** مُبرمج ومُحقَّق بالمنطق و`tsc`، لكن لم يُنفّذ على سلسلة `Devnet` الحية بعد.
