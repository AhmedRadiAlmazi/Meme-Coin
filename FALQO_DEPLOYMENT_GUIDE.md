# FALQO (`$FALQ`) — Deployment Guide

## 1. تشغيل الاختبارات المحلية (مجاني تماماً)
```powershell
# Token unit & security tests
cd "D:\Meme Coin\falqo-coin\token"
npm run build
npm test

# Finance ledger tests & summary
cd "D:\Meme Coin\falqo-coin\finance"
node --test report.test.mjs
node report.mjs
```

## 2. دورة `Solana Devnet` الكاملة (`\$0`)
```powershell
cd "D:\Meme Coin\falqo-coin\token"
Copy-Item .env.example .env
npm run generate-wallet
npm run airdrop          # أو استخدم https://faucet.solana.com عند 429
npm run create-token
npm run mint-supply
npm run create-metadata -- --allow-placeholder   # أو بعد رفع token.json على IPFS
npm run distribute
npm run burn-tokens
npm run revoke-authority
npm run verify-token -- --strict
```

## 3. تشغيل الموقع الرسمي محلياً
```powershell
cd "D:\Meme Coin\falqo-coin\website"
Copy-Item .env.example .env.local
npm run dev
```
> اترك `NEXT_PUBLIC_FALQO_MINT` فارغاً حتى الإطلاق الرسمي على `Mainnet`؛ عندها فقط أضف عنوان العملة الرسمي.

## 4. نشر الموقع على `Vercel`
1. ارفع المشروع إلى مستودع GitHub خاص أو عام (بعد التأكد من عدم وجود `.env` أو `.state/`).
2. اختر مجلد الجذر `website/`.
3. اضبط متغيرات البيئة في Vercel (`NEXT_PUBLIC_SOLANA_CLUSTER`، ولاحقاً `NEXT_PUBLIC_FALQO_MINT`).
