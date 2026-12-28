export interface ProviderBudgetState {
  id: string;
  provider: string;
  chain: string;
  day: string;
  month: string;
  requests: number;
  monthlyRequests: number;
  errors: number;
  consecutiveErrors: number;
  softLimitDaily: number;
  hardLimitDaily: number;
  hardLimitMonthly: number;
  circuitState: "closed" | "open" | "half_open";
  circuitOpenedAt: number | null;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
}

interface GlobalProviderCounters {
  day: string;
  month: string;
  requests: number;
  monthlyRequests: number;
  hardDaily: number;
  hardMonthly: number;
}

const GLOBAL_LIMITS: Record<string, { hardDaily: number; hardMonthly: number }> = {
  "helius-rpc": { hardDaily: 30_000, hardMonthly: 900_000 },
  "alchemy-rpc": { hardDaily: 40_000, hardMonthly: 1_000_000 },
  "solana-public-rpc": { hardDaily: 8_000, hardMonthly: 200_000 },
  "solana-mainnet-public-rpc": { hardDaily: 8_000, hardMonthly: 200_000 },
  "solana-mainnet-publicnode": { hardDaily: 8_000, hardMonthly: 200_000 },
  "solana-devnet-public-rpc": { hardDaily: 5_000, hardMonthly: 120_000 },
  dexscreener: { hardDaily: 25_000, hardMonthly: 600_000 },
  geckoterminal: { hardDaily: 4_500, hardMonthly: 100_000 },
};

const NETWORK_SHARE_LIMITS: Record<string, { softDaily: number; hardDaily: number; hardMonthly: number }> = {
  "helius-rpc::solana": { softDaily: 22_000, hardDaily: 27_000, hardMonthly: 810_000 },
  "helius-rpc::solana-devnet": { softDaily: 2_000, hardDaily: 3_000, hardMonthly: 90_000 },
  "alchemy-rpc::solana": { softDaily: 24_000, hardDaily: 36_000, hardMonthly: 900_000 },
  "alchemy-rpc::solana-devnet": { softDaily: 2_500, hardDaily: 4_000, hardMonthly: 100_000 },
  "solana-mainnet-publicnode::solana": { softDaily: 5_000, hardDaily: 8_000, hardMonthly: 200_000 },
  "solana-mainnet-public-rpc::solana": { softDaily: 5_000, hardDaily: 8_000, hardMonthly: 200_000 },
  "solana-devnet-public-rpc::solana-devnet": { softDaily: 3_000, hardDaily: 5_000, hardMonthly: 120_000 },
  "dexscreener::solana": { softDaily: 18_000, hardDaily: 25_000, hardMonthly: 600_000 },
  "geckoterminal::solana": { softDaily: 3_000, hardDaily: 4_500, hardMonthly: 100_000 },
};

const CIRCUIT_COOLDOWN_MS = 60_000;
const CIRCUIT_ERROR_THRESHOLD = 3;

function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

function utcMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

function makeBudgetKey(providerId: string, chain: string): string {
  return `${providerId}::${chain}`;
}

/**
 * Four-layer free-tier budget manager:
 *  1. Provider Global Budget (shared across Mainnet + Devnet when using the same API key)
 *  2. Network Budget & Circuit Breaker (isolated per provider + chain so Devnet errors never trip Mainnet)
 *  3. Endpoint Credit Weighting (`costUnits` parameter for heavier RPC methods)
 *  4. Privacy-preserving in-isolate Client Rate Limiter
 *
 * IMPORTANT ARCHITECTURAL LIMITATION (Cloudflare Workers Free):
 * Counters inside a Worker isolate are NOT globally consistent across PoPs/isolates.
 * Global cost protection relies on Edge Cache API (`caches.default`) + Request Coalescing
 * + conservative TTLs + provider dashboard hard-free-tier enforcement (no billing card attached).
 */
class FreeTierBudgetManager {
  private states = new Map<string, ProviderBudgetState>();
  private globalStates = new Map<string, GlobalProviderCounters>();
  private inflight = new Map<string, Promise<unknown>>();
  private clientBuckets = new Map<string, { count: number; resetAt: number }>();

  private ensureGlobal(providerId: string): GlobalProviderCounters {
    const today = utcDay();
    const month = utcMonth();
    const existing = this.globalStates.get(providerId);
    if (existing && existing.day === today && existing.month === month) {
      return existing;
    }
    const limits = GLOBAL_LIMITS[providerId] ?? { hardDaily: 5_000, hardMonthly: 120_000 };
    const fresh: GlobalProviderCounters = {
      day: today,
      month,
      requests: 0,
      monthlyRequests: existing && existing.month === month ? existing.monthlyRequests : 0,
      hardDaily: limits.hardDaily,
      hardMonthly: limits.hardMonthly,
    };
    this.globalStates.set(providerId, fresh);
    return fresh;
  }

  private ensureState(providerId: string, chain = "solana"): ProviderBudgetState {
    const today = utcDay();
    const month = utcMonth();
    const key = makeBudgetKey(providerId, chain);
    const existing = this.states.get(key);

    if (existing && existing.day === today && existing.month === month) {
      return existing;
    }

    const limits = NETWORK_SHARE_LIMITS[key] ?? {
      softDaily: 3_000,
      hardDaily: 5_000,
      hardMonthly: 120_000,
    };

    const fresh: ProviderBudgetState = {
      id: key,
      provider: providerId,
      chain,
      day: today,
      month,
      requests: 0,
      monthlyRequests: existing && existing.month === month ? existing.monthlyRequests : 0,
      errors: 0,
      consecutiveErrors: 0,
      softLimitDaily: limits.softDaily,
      hardLimitDaily: limits.hardDaily,
      hardLimitMonthly: limits.hardMonthly,
      circuitState: "closed",
      circuitOpenedAt: null,
      lastSuccessAt: existing?.lastSuccessAt ?? null,
      lastErrorAt: existing?.lastErrorAt ?? null,
    };
    this.states.set(key, fresh);
    return fresh;
  }

  canCall(
    providerId: string,
    chain = "solana"
  ): { allowed: boolean; reason?: "budget_exhausted" | "global_budget_exhausted" | "circuit_open" } {
    const global = this.ensureGlobal(providerId);
    if (global.requests >= global.hardDaily || global.monthlyRequests >= global.hardMonthly) {
      return { allowed: false, reason: "global_budget_exhausted" };
    }

    const state = this.ensureState(providerId, chain);
    if (
      state.requests >= state.hardLimitDaily ||
      state.monthlyRequests >= state.hardLimitMonthly
    ) {
      return { allowed: false, reason: "budget_exhausted" };
    }
    if (state.circuitState === "open") {
      if (state.circuitOpenedAt && Date.now() - state.circuitOpenedAt >= CIRCUIT_COOLDOWN_MS) {
        state.circuitState = "half_open";
        return { allowed: true };
      }
      return { allowed: false, reason: "circuit_open" };
    }
    return { allowed: true };
  }

  isSoftCapped(providerId: string, chain = "solana"): boolean {
    const state = this.ensureState(providerId, chain);
    return state.requests >= state.softLimitDaily;
  }

  recordAttempt(providerId: string, costUnits = 1, chain = "solana"): void {
    const units = Math.max(1, costUnits);
    const global = this.ensureGlobal(providerId);
    global.requests += units;
    global.monthlyRequests += units;

    const state = this.ensureState(providerId, chain);
    state.requests += units;
    state.monthlyRequests += units;
  }

  recordSuccess(providerId: string, chain = "solana"): void {
    const state = this.ensureState(providerId, chain);
    state.consecutiveErrors = 0;
    state.circuitState = "closed";
    state.circuitOpenedAt = null;
    state.lastSuccessAt = new Date().toISOString();
  }

  recordError(providerId: string, chain = "solana"): void {
    const state = this.ensureState(providerId, chain);
    state.errors += 1;
    state.consecutiveErrors += 1;
    state.lastErrorAt = new Date().toISOString();
    if (state.consecutiveErrors >= CIRCUIT_ERROR_THRESHOLD) {
      state.circuitState = "open";
      state.circuitOpenedAt = Date.now();
    }
  }

  /**
   * Privacy-preserving in-isolate sliding window rate limit for incoming API clients.
   */
  checkClientRateLimit(
    clientKey: string,
    bucket: string,
    maxRequests: number,
    windowMs: number
  ): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const now = Date.now();
    const key = `${bucket}:${clientKey}`;
    const entry = this.clientBuckets.get(key);

    if (!entry || now >= entry.resetAt) {
      if (this.clientBuckets.size > 2_000) {
        for (const [k, v] of this.clientBuckets) {
          if (now >= v.resetAt) this.clientBuckets.delete(k);
        }
        if (this.clientBuckets.size > 2_000) {
          const oldestKey = this.clientBuckets.keys().next().value;
          if (oldestKey) this.clientBuckets.delete(oldestKey);
        }
      }
      this.clientBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: Math.max(0, maxRequests - 1), retryAfterSeconds: 0 };
    }

    if (entry.count >= maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    }

    entry.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - entry.count),
      retryAfterSeconds: 0,
    };
  }

  coalesce<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const existing = this.inflight.get(key) as Promise<T> | undefined;
    if (existing) return existing;

    const promise = fn().finally(() => {
      this.inflight.delete(key);
    });
    this.inflight.set(key, promise);
    return promise;
  }

  getPublicHealthSnapshot() {
    const entries: Array<{ provider: string; chain: string }> = [
      { provider: "helius-rpc", chain: "solana" },
      { provider: "alchemy-rpc", chain: "solana" },
      { provider: "alchemy-rpc", chain: "solana-devnet" },
      { provider: "solana-mainnet-publicnode", chain: "solana" },
      { provider: "solana-mainnet-public-rpc", chain: "solana" },
      { provider: "solana-devnet-public-rpc", chain: "solana-devnet" },
      { provider: "dexscreener", chain: "solana" },
      { provider: "geckoterminal", chain: "solana" },
    ];

    return entries.map(({ provider, chain }) => {
      const s = this.ensureState(provider, chain);
      const g = this.ensureGlobal(provider);
      const status =
        g.requests >= g.hardDaily ||
        g.monthlyRequests >= g.hardMonthly ||
        s.requests >= s.hardLimitDaily ||
        s.monthlyRequests >= s.hardLimitMonthly
          ? "degraded"
          : s.circuitState === "open"
            ? "down"
            : s.requests >= s.softLimitDaily
              ? "degraded"
              : "operational";
      return {
        provider: `${provider} (${chain})`,
        chain,
        status,
        circuitState: s.circuitState,
        lastSuccessAt: s.lastSuccessAt,
        lastErrorAt: s.lastErrorAt,
        budgetUtilizationPct: Number(((s.requests / s.hardLimitDaily) * 100).toFixed(2)),
        globalUtilizationPct: Number(((g.requests / g.hardDaily) * 100).toFixed(2)),
        monthlyUtilizationPct: Number(((g.monthlyRequests / g.hardMonthly) * 100).toFixed(2)),
      };
    });
  }

  reset(): void {
    this.states.clear();
    this.globalStates.clear();
    this.inflight.clear();
    this.clientBuckets.clear();
  }
}

export const budgetManager = new FreeTierBudgetManager();

export async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs = 5500
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
