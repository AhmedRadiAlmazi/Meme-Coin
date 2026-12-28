# FALQO Radar (`عين الصقر`) — System Architecture (Phase 0)

**الغرض:** تصميم معمارية Modular، قابلة للتوسع، ومتوافقة تماماً مع البنية الحالية (`Next.js + vinext + Cloudflare Workers`) دون كسر أي مسار قائم (`/`, `/radar`, `/api/inspect`, `/api/token-stats`).

---

## 1. المخطط المعماري العام

```mermaid
flowchart TD
    User["User Browser (EN / AR / ZH / ES / RU)"]
    CF["Cloudflare Edge (WAF / Rate Limit / Turnstile)"]
    App["vinext App Router (Cloudflare Worker)"]
    Gateway["API Gateway (/api/v1/* + Legacy Adapters)"]
    Budget["Free-Tier Budget Manager (Coalescing + Circuit Breaker)"]
    L1["L1 Cache (Cloudflare Cache API)"]
    L2["L2 Store (Cloudflare D1)"]
    KV["Config & Health State (Cloudflare KV)"]

    subgraph Services["Domain Services"]
        MarketSvc["Market Data Service"]
        ChainSvc["Blockchain Data Service"]
        SecSvc["Token Security Service"]
        RiskSvc["Risk Analysis Engine"]
        HolderSvc["Holder Analytics Service"]
        DiscSvc["Token Discovery Service"]
    end

    subgraph Adapters["Provider & Blockchain Adapters"]
        SolAdapter["SolanaAdapter (Mainnet / Devnet)"]
        EvmAdapter["Future EVM / TON Adapters"]
        DexProv["DexScreenerProvider"]
        GeckoProv["GeckoTerminalProvider"]
        RpcProv["SolanaRpcProvider (Helius -> Alchemy -> Public)"]
        SecProv["SecurityDataProvider (On-Chain -> RugCheck -> GoPlus)"]
    end

    User --> CF --> App --> Gateway
    Gateway --> Budget
    Budget --> L1
    Budget --> L2
    Budget --> KV
    Gateway --> Services
    MarketSvc --> DexProv
    MarketSvc --> GeckoProv
    ChainSvc --> SolAdapter
    ChainSvc -.-> EvmAdapter
    SolAdapter --> RpcProv
    SecSvc --> RpcProv
    SecSvc --> SecProv
    HolderSvc --> RpcProv
    DiscSvc --> DexProv
    DiscSvc --> GeckoProv
    SecSvc --> RiskSvc
    MarketSvc --> RiskSvc
    HolderSvc --> RiskSvc
```

---

## 2. واجهات التوسع الأساسية (Contracts)

### 2.1 `BlockchainAdapter`
```ts
export type ChainId = "solana" | "solana-devnet" | "ethereum" | "bsc" | "base" | "polygon" | "arbitrum" | "avalanche" | "ton";

export interface NormalizedResult<T> {
  data: T | null;
  chain: ChainId;
  source: string;
  fetchedAt: string;
  stale: boolean;
  cached: boolean;
  coverage: number; // 0..1
  warnings: string[];
}

export interface BlockchainAdapter {
  readonly chain: ChainId;
  validateAddress(address: string): boolean;
  getTokenMetadata(address: string): Promise<NormalizedResult<TokenCoreInfo>>;
  getSecuritySignals(address: string): Promise<NormalizedResult<SecuritySignal[]>>;
  getTopHolders(address: string, limit?: number): Promise<NormalizedResult<HolderSnapshot>>;
  getWalletOverview(address: string): Promise<NormalizedResult<WalletOverview>>;
  getExplorerUrl(type: "token" | "wallet" | "tx", id: string): string;
}
```

### 2.2 `DataProvider`
كل مزود خارجي يلتزم بواجهة موحدة تفرض:
- مهلة زمنية (`AbortController` بـ 4–6 ثوانٍ).
- تسجيل استهلاك الرصيد (`costUnits`) في `Free-Tier Budget Manager`.
- ترجمة الأخطاء (`429`, `5xx`, `timeout`) إلى حالات موحدة دون تسريب استثناءات خام.
- `Circuit Breaker` (فتح الدائرة 60–300 ثانية بعد 3 أخطاء متتالية).
- `Failover` تلقائي فقط للمزود البديل المصرح به.

---

## 3. سلسلة الترتيب للبيانات (Provider Priority & Failover)

| نوع البيانات | الأساسي | الاحتياطي 1 | الاحتياطي 2 | عند فشل الجميع |
| :--- | :--- | :--- | :--- | :--- |
| **صلاحيات العملة و`Token-2022`** | Helius RPC | Alchemy RPC | Solana Public RPC | آخر لقطة `D1` (موسومة `stale: true`) أو `unavailable` |
| **بيانات السوق (السعر/السيولة/الحجم)** | DexScreener | GeckoTerminal | — | آخر لقطة `D1` أو `unavailable` |
| **الشموع التاريخية (OHLCV)** | GeckoTerminal | — | — | رسالة واضحة بعدم توفر البيانات (بدون رسم وهمي) |
| **إشارات الأمان الثانوية** | فحص On-Chain داخلي | RugCheck (cached) | GoPlus | الاعتماد على On-Chain فقط مع خفض `confidence` |
| **أكبر 20 حساب توكن** | Helius RPC | Alchemy RPC | Solana Public RPC | `unavailable` |

---

## 4. استراتيجية التخزين المؤقت متعددة الطبقات (Multi-Layer Caching)

1. **L0 — In-Isolate Request Coalescing:** دمج الطلبات المتزامنة لنفس `(chain, address, endpoint)` في نفس `Worker isolate` في `Promise` واحد لتجنب إرسال 20 طلباً متطابقاً للمزود الخارجي.
2. **L1 — Cloudflare Cache API (`caches.default`):**
   - `token/market`: TTL `45s` + `stale-while-revalidate=120s`
   - `token/security`: TTL `180s` (الصلاحيات نادراً ما تتغير كل ثانية) + `stale-while-revalidate=600s`
   - `token/holders`: TTL `300s`
   - `token/chart`: TTL `180s`–`600s` حسب الإطار الزمني
   - `discovery/trending`: TTL `120s`
3. **L2 — Cloudflare D1:**
   - تخزين آخر لقطة موثقة لكل عملة تم فحصها لاستعادتها عند انقطاع المزود أو تجاوز الحصة (`Stale Fallback`) وتقليل كتابات `KV`.
4. **KV (كتابة منخفضة جداً):**
   - حالة `Circuit Breaker` العامة، إعدادات `Budget Manager`، وملخص `SystemHealth` فقط (أقل من 200 كتابة/يوم).

---

## 5. التوافق الخلفي مع المشروع الحالي (Backward Compatibility)

- تبقى المسارات الحالية عاملة دون كسر:
  - `/` (موقع FALQO الرسمي)
  - `/radar` (يعاد توجيهه أو تحديثه لاستخدام نفس طبقة `/api/v1/*`)
  - `/api/inspect` (يتحول لاحقاً إلى غلاف رقيق فوق خدمة `TokenAnalysisService` للحفاظ على نفس شكل JSON القديم)
  - `/api/token-stats` (يبقى متوافقاً مع وضع `pre_launch` الحالي)

---

## 6. هيكل المجلدات المقترح في `website/` (للمرحلة 1 لاحقاً)

```text
website/
  app/
    api/
      inspect/route.ts          # Legacy wrapper
      token-stats/route.ts      # Legacy FALQO stats
      v1/                       # New versioned REST API
    token/[chain]/[address]/page.tsx
    wallet/[chain]/[address]/page.tsx   # Phase 3
    discover/page.tsx                   # Phase 2
    compare/page.tsx                    # Phase 2
    watchlists/page.tsx                 # Phase 2
    status/page.tsx
    methodology/page.tsx
    sources/page.tsx
    about/page.tsx
    privacy/page.tsx
    terms/page.tsx
  lib/
    radar/
      adapters/                 # BlockchainAdapter implementations
      providers/                # DexScreener, GeckoTerminal, SolanaRPC, RugCheck, GoPlus
      services/                 # Market, Security, Risk, Holders, Discovery
      budget/                   # Free-Tier Budget Manager, Circuit Breaker, Coalescer
      cache/                    # L1 Cache API + L2 D1 repository
      schemas/                  # Zod validation & normalized types
    i18n/                       # Modular locale files (en, ar, zh-CN, es, ru)
```
