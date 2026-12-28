# FALQO Radar (`عين الصقر`) — REST API Contract (v1)

**النمط:** REST JSON API قابلة للإصدار (`/api/v1/*`) مع الحفاظ على التوافق الخلفي لـ `/api/inspect` و`/api/token-stats`.

---

## 1. الغلاف الموحّد لكل استجابة (Response Envelope)

```json
{
  "ok": true,
  "chain": "solana",
  "data": {},
  "meta": {
    "source": ["helius-rpc", "dexscreener"],
    "fetchedAt": "2026-12-28T10:00:00.000Z",
    "status": "fresh",
    "cached": false,
    "coverage": 0.85,
    "stale": false,
    "warnings": [],
    "disclaimer": "Informational only. Not financial advice."
  },
  "errors": []
}
```

**حالات `meta.status`:** `fresh` | `cached` | `stale` | `partial` | `unavailable`.  
**رموز الخطأ الموحدة (`errors[]`):** `INVALID_INPUT`, `INVALID_ADDRESS`, `NOT_FOUND`, `RATE_LIMITED`, `BUDGET_EXHAUSTED`, `PROVIDER_UNAVAILABLE`, `INTERNAL_ERROR`. (لا تُرسل `stack trace` أو `err.message` الخام للعموم أبداً).

---

## 2. قائمة نقاط النهاية (Endpoints)

| Method & Path | الوصف | الحالة / المرحلة | TTL المقترح (L1 Cache) |
| :--- | :--- | :---: | :---: |
| `GET /api/v1/tokens/search?q=&chain=` | بحث بالاسم أو الرمز أو Mint/Pair | Phase 1 | 60s |
| `GET /api/v1/token/:chain/:address` | ملخص شامل (Core + Market + Security + Risk) | Phase 1 | 45s |
| `GET /api/v1/token/:chain/:address/market` | السعر، Market Cap (منفصل عن FDV)، السيولة، الحجم، الأزواج | Phase 1 | 45s |
| `GET /api/v1/token/:chain/:address/security` | صلاحيات `SPL`/`Token-2022` وMetadata + إشارات ثانوية | Phase 1 | 180s |
| `GET /api/v1/token/:chain/:address/risk` | الدرجة (إن كفت البيانات)، `riskLevel`, `dataConfidence`, `dataCoverage`, التفصيل | Phase 1 | 180s |
| `GET /api/v1/token/:chain/:address/chart?tf=` | شموع OHLCV (`5m`,`15m`,`1h`,`6h`,`24h`,`7d`,`30d` حسب المتاح من GeckoTerminal) | Phase 2 | 180s–600s |
| `GET /api/v1/token/:chain/:address/holders` | أكبر 20 حساب توكن مع تمييز `token_accounts` عن `owners` | Phase 3 | 300s |
| `GET /api/v1/wallet/:chain/:address` | أرصدة عامة وتوكنات وآخر المعاملات (بدون ربط محفظة) | Phase 3 | 120s |
| `GET /api/v1/discovery?chain=&filter=&limit=` | `new_pairs`, `trending`, `high_volume`, `unusual_activity` | Phase 2 | 120s |
| `GET /api/v1/trending?chain=` | اختصار للقائمة الرائجة مع شرح معيار الترتيب | Phase 2 | 120s |
| `GET /api/v1/compare?chain=&addresses=a,b,c` | مقارنة 2 إلى 5 عملات مع توضيح فروق وقت التحديث | Phase 2 | 60s |
| `GET /api/v1/health` | حالة النظام والمزودين (بدون تفاصيل حساسة) | Phase 1 | 30s |

### نقاط النهاية التوافقية (Legacy — تبقى عاملة)
- `GET /api/inspect?mint=&cluster=`
- `GET /api/token-stats`

---

## 3. مواصفة OpenAPI 3.1 مختصرة

```yaml
openapi: 3.1.0
info:
  title: FALQO Radar API
  version: 1.0.0
  description: Read-only crypto intelligence API. Zero financial advice.
servers:
  - url: https://app.falqo.workers.dev/api/v1
paths:
  /token/{chain}/{address}:
    get:
      summary: Get normalized token overview
      parameters:
        - name: chain
          in: path
          required: true
          schema:
            type: string
            enum: [solana, solana-devnet]
        - name: address
          in: path
          required: true
          schema:
            type: string
            pattern: "^[1-9A-HJ-NP-Za-km-z]{32,44}$"
      responses:
        "200":
          description: Normalized token envelope
        "400":
          description: Invalid chain or address format
        "429":
          description: Rate limit exceeded
        "503":
          description: Providers unavailable and no stale cache exists
  /health:
    get:
      summary: Public system and provider health summary
      responses:
        "200":
          description: Public health status without secrets
```

---

## 4. قيود الأمان والتحقق على مستوى API

- التحقق الصارم من `chain` ضمن قائمة مسموحة (`allowlist`).
- التحقق الصارم من `address` حسب صيغة الشبكة (`Base58` لـ Solana بطول 32–44).
- تقييد `compare` بين **2 و5 عناوين** فقط لمنع تضخيم الطلبات (`amplification`).
- تقييد `limit` في `discovery` بحد أقصى `50`.
- ضبط رؤوس `Cache-Control: public, s-maxage=..., stale-while-revalidate=...`.
