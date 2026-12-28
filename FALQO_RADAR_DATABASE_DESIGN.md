# FALQO Radar (`عين الصقر`) — Database & Storage Design (Phase 0)

**محرك البيانات المختار:** **Cloudflare D1** (SQLite Serverless) كـ `L2 Persistent Store`، مع **Cloudflare Cache API** كـ `L1 Edge Cache`، و**Cloudflare KV** لإعدادات النظام والحالة العامة فقط (بسبب قيد **1,000 كتابة/يوم** في KV المجاني).

**حدود D1 المجانية المرجعية:** 5 GB إجمالي (500 MB للقاعدة الواحدة)، 5M قراءة صفوف/يوم، 100,000 كتابة صفوف/يوم.

---

## 1. استراتيجية توزيع التخزين

| نوع البيانات | مكان التخزين | السبب |
| :--- | :--- | :--- |
| استجابات API الحية (45s–300s) | `Cache API` (`L1`) | صفر كتابات D1/KV وسرعة عالية على الحافة |
| آخر حالة موثقة للعملات، الأزواج، الفحوصات، المخاطر، اللقطات المختصرة | `Cloudflare D1` (`L2`) | 100k كتابة/يوم تكفي لـ MVP مع Fallback عند تعطل المزود |
| إعدادات `Circuit Breaker` و`SystemHealth` | `Cloudflare KV` | قراءات متكررة وكتابات نادرة (<200/يوم) |
| قوائم المراقبة (`Watchlists`) والتنبيهات المحلية | `Browser LocalStorage / IndexedDB` | \$0 تخزين خادمي + خصوصية كاملة بدون تسجيل دخول |
| تقارير التصدير (`PDF` / `CSV` / `JSON`) | تُولَّد داخل المتصفح (`Client-side`) | تفادي الحاجة إلى `R2` أو بطاقة بنكية |

---

## 2. مخطط قاعدة البيانات المقترح (D1 SQLite Schema)

```sql
-- 1. Tokens
CREATE TABLE IF NOT EXISTS tokens (
  id TEXT PRIMARY KEY,                 -- "{chain}:{address}"
  chain TEXT NOT NULL,
  address TEXT NOT NULL,
  program TEXT,                        -- "spl-token" | "token-2022" | "erc20" | ...
  symbol TEXT,
  name TEXT,
  decimals INTEGER,
  total_supply TEXT,                   -- raw decimal string
  circulating_supply TEXT,             -- nullable if unknown
  logo_url TEXT,                       -- validated https URL only
  created_at_chain TEXT,               -- ISO timestamp if verified
  metadata_json TEXT,                  -- sanitized JSON
  first_seen_at TEXT NOT NULL,
  last_updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tokens_chain_addr ON tokens(chain, address);
CREATE INDEX IF NOT EXISTS idx_tokens_symbol ON tokens(symbol);

-- 2. Token Pairs
CREATE TABLE IF NOT EXISTS token_pairs (
  id TEXT PRIMARY KEY,                 -- "{chain}:{pair_address}"
  token_id TEXT NOT NULL REFERENCES tokens(id) ON DELETE CASCADE,
  chain TEXT NOT NULL,
  pair_address TEXT NOT NULL,
  dex_id TEXT,
  quote_symbol TEXT,
  pair_url TEXT,
  pair_created_at TEXT,
  liquidity_usd REAL,
  volume_24h_usd REAL,
  is_primary INTEGER NOT NULL DEFAULT 0,
  last_updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_pairs_token ON token_pairs(token_id);

-- 3. Market Snapshots (Latest + bounded hourly history)
CREATE TABLE IF NOT EXISTS market_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_id TEXT NOT NULL REFERENCES tokens(id) ON DELETE CASCADE,
  price_usd REAL,
  market_cap REAL,
  fdv REAL,
  liquidity_usd REAL,
  volume_24h_usd REAL,
  price_change_5m REAL,
  price_change_1h REAL,
  price_change_6h REAL,
  price_change_24h REAL,
  buys_24h INTEGER,
  sells_24h INTEGER,
  source TEXT NOT NULL,
  fetched_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_market_token_time ON market_snapshots(token_id, fetched_at DESC);

-- 4. Security Checks
CREATE TABLE IF NOT EXISTS security_checks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_id TEXT NOT NULL REFERENCES tokens(id) ON DELETE CASCADE,
  check_id TEXT NOT NULL,              -- e.g. "mint_authority", "token_2022_transfer_fee"
  status TEXT NOT NULL,                -- verified | warning | high_risk | unknown | unavailable | not_applicable
  risk_weight REAL,
  value_text TEXT,
  explanation_key TEXT NOT NULL,       -- i18n key
  evidence_url TEXT,
  source TEXT NOT NULL,
  checked_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sec_token ON security_checks(token_id, check_id);

-- 5. Risk Assessments
CREATE TABLE IF NOT EXISTS risk_assessments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_id TEXT NOT NULL REFERENCES tokens(id) ON DELETE CASCADE,
  score INTEGER,                       -- 0..100 or NULL if insufficient data
  risk_level TEXT NOT NULL,            -- lower_risk | moderate | elevated | high | insufficient_data
  data_confidence REAL NOT NULL,       -- 0..1
  data_coverage REAL NOT NULL,         -- 0..1
  breakdown_json TEXT NOT NULL,        -- factor-by-factor weights & reasons
  methodology_version TEXT NOT NULL,
  assessed_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_risk_token_time ON risk_assessments(token_id, assessed_at DESC);

-- 6. Holder Snapshots (Phase 3 - top N summary only)
CREATE TABLE IF NOT EXISTS holder_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_id TEXT NOT NULL REFERENCES tokens(id) ON DELETE CASCADE,
  account_scope TEXT NOT NULL,         -- "top_token_accounts" (NOT unique owners)
  top1_pct REAL,
  top10_pct REAL,
  top20_pct REAL,
  entries_json TEXT NOT NULL,          -- compact array of top 20 entries
  source TEXT NOT NULL,
  fetched_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_holders_token_time ON holder_snapshots(token_id, fetched_at DESC);

-- 7. Data Providers & Daily Usage Budget
CREATE TABLE IF NOT EXISTS data_providers (
  id TEXT PRIMARY KEY,                 -- "helius" | "alchemy" | "dexscreener" | "geckoterminal" | "rugcheck" | "goplus"
  enabled INTEGER NOT NULL DEFAULT 1,
  daily_soft_limit INTEGER NOT NULL,
  daily_hard_limit INTEGER NOT NULL,
  circuit_state TEXT NOT NULL DEFAULT 'closed', -- closed | open | half_open
  last_success_at TEXT,
  last_error_at TEXT
);

CREATE TABLE IF NOT EXISTS provider_usage (
  day TEXT NOT NULL,                   -- "YYYY-MM-DD" UTC
  provider_id TEXT NOT NULL REFERENCES data_providers(id),
  requests_count INTEGER NOT NULL DEFAULT 0,
  cost_units INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, provider_id)
);

-- 8. System Health
CREATE TABLE IF NOT EXISTS system_health (
  component TEXT PRIMARY KEY,
  status TEXT NOT NULL,                -- operational | degraded | down
  last_checked_at TEXT NOT NULL,
  summary TEXT
);
```

*(تُؤجَّل جداول `wallet_snapshots` و`watchlists` السحابية و`alerts` الخادمية حتى المراحل 3–4 أو ما بعد التحقق من الميزانية، لتبقى قاعدة البيانات صغيرة وسريعة).*

---

## 3. سياسة الاحتفاظ بالبيانات والحجم (Retention Policy)

- **الهدف:** إبقاء حجم D1 أقل من **100 MB** (20% من حد القاعدة المجانية 500 MB) في المرحلة الأولى.
- **`market_snapshots`:** حفظ آخر لقطة واحدة فوراً + تجميع ساعي بحد أقصى **7 أيام** للعملات النشطة ثم حذف تلقائي.
- **`security_checks` و`risk_assessments`:** تحديث/استبدال آخر تقييم لنفس `methodology_version` أو الاحتفاظ بآخر **5 لقطات** فقط لكل عملة.
- **`holder_snapshots`:** آخر **3 لقطات** لكل عملة.
- **`provider_usage`:** الاحتفاظ لـ **90 يوماً**.
- **النسخ الاحتياطي والترحيل:** استخدام `wrangler d1 migrations` للترحيل الآمن، وتصدير دوري اختياري (`d1 export`) محلياً.
