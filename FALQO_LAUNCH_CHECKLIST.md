# FALQO (`$FALQ`) — Pre-Launch Checklist

لا يُسمح بأي خطوة على `Solana Mainnet` قبل إغلاق جميع البنود التالية:

- [x] مراجعة وتوثيق الوضع الحالي (`FALQO_CURRENT_STATE_AUDIT.md`)
- [x] تحصين سكريبتات `SPL Token` ومنع التكرار واستخدام `BigInt`
- [x] نجاح اختبارات الوحدة والأمان (`token/tests/config.test.ts` — 11/11)
- [x] بناء نظام المالية المحلي المنفصل عن القيمة السوقية (`finance/` — 2/2)
- [x] توليد الأصول البصرية (`branding/logo.png`, `mascot.png`, `banner.png`)
- [x] بناء الموقع ثنائي اللغة ولوحة المتابعة (`website/`) بدون بيانات وهمية
- [ ] **قرار حاسم:** حسم تعارض رمز `$FALQ` مع عملة `Falqon (FALQ)` القائمة
- [ ] تنفيذ دورة `Solana Devnet` الحية وتوثيق روابط `Solscan (Devnet)` في `token/tests/smoke-test.md`
- [ ] حجز حسابات X وTelegram والتحقق من توفرها
- [ ] رفع `logo.png` و`token.json` نهائيين على `IPFS / Pinata`
- [ ] مراجعة الوضع القانوني المحلي
- [ ] التأكد من سعر `SOL` اللحظي واختيار منصة الإطلاق النهائية (`Pump.fun` / `LaunchLab`)
- [ ] **موافقة المستخدم الصريحة والمستقلة** قبل أي إنفاق مالي أو إطلاق على `Mainnet`
