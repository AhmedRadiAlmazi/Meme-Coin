export interface ProviderBudgetState {
  id: string;
  day: string;
  requests: number;
  errors: number;
  consecutiveErrors: number;
  softLimitDaily: number;
  hardLimitDaily: number;
  circuitState: "closed" | "open" | "half_open";
  circuitOpenedAt: number | null;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
}

const DEFAULT_LIMITS: Record<string, { soft: number; hard: number }> = {
  "helius-rpc": { soft: 23_000, hard: 30_000 },
  "alchemy-rpc": { soft: 700_000, hard: 900_000 },
  "solana-public-rpc": { soft: 5_000, hard: 8_000 },
  "solana-mainnet-public-rpc": { soft: 5_000, hard: 8_000 },
  "solana-mainnet-publicnode": { soft: 5_000, hard: 8_000 },
  "solana-devnet-public-rpc": { soft: 5_000, hard: 8_000 },
  dexscreener: { soft: 20_000, hard: 30_000 },
  geckoterminal: { soft: 4_000, hard: 6_000 },
  rugcheck: { soft: 5_000, hard: 8_000 },
};

const CIRCUIT_COOLDOWN_MS = 60_000;
const CIRCUIT_ERROR_THRESHOLD = 3;

function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

class FreeTierBudgetManager {
  private states = new Map<string, ProviderBudgetState>();
  private inflight = new Map<string, Promise<unknown>>();

  private ensureState(providerId: string): ProviderBudgetState {
    const today = utcDay();
    const existing = this.states.get(providerId);
    if (existing && existing.day === today) {
      return existing;
    }
    const limits = DEFAULT_LIMITS[providerId] ?? { soft: 5_000, hard: 10_000 };
    const fresh: ProviderBudgetState = {
      id: providerId,
      day: today,
      requests: 0,
      errors: 0,
      consecutiveErrors: 0,
      softLimitDaily: limits.soft,
      hardLimitDaily: limits.hard,
      circuitState: "closed",
      circuitOpenedAt: null,
      lastSuccessAt: existing?.lastSuccessAt ?? null,
      lastErrorAt: existing?.lastErrorAt ?? null,
    };
    this.states.set(providerId, fresh);
    return fresh;
  }

  canCall(providerId: string): { allowed: boolean; reason?: "budget_exhausted" | "circuit_open" } {
    const state = this.ensureState(providerId);
    if (state.requests >= state.hardLimitDaily) {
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

  isSoftCapped(providerId: string): boolean {
    const state = this.ensureState(providerId);
    return state.requests >= state.softLimitDaily;
  }

  recordAttempt(providerId: string, costUnits = 1): void {
    const state = this.ensureState(providerId);
    state.requests += Math.max(1, costUnits);
  }

  recordSuccess(providerId: string): void {
    const state = this.ensureState(providerId);
    state.consecutiveErrors = 0;
    state.circuitState = "closed";
    state.circuitOpenedAt = null;
    state.lastSuccessAt = new Date().toISOString();
  }

  recordError(providerId: string): void {
    const state = this.ensureState(providerId);
    state.errors += 1;
    state.consecutiveErrors += 1;
    state.lastErrorAt = new Date().toISOString();
    if (state.consecutiveErrors >= CIRCUIT_ERROR_THRESHOLD) {
      state.circuitState = "open";
      state.circuitOpenedAt = Date.now();
    }
  }

  /**
   * Request coalescing: ensures concurrent identical requests share one upstream promise.
   */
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
    const ids = Object.keys(DEFAULT_LIMITS);
    return ids.map((id) => {
      const s = this.ensureState(id);
      const status =
        s.requests >= s.hardLimitDaily
          ? "degraded"
          : s.circuitState === "open"
            ? "down"
            : s.requests >= s.softLimitDaily
              ? "degraded"
              : "operational";
      return {
        provider: id,
        status,
        circuitState: s.circuitState,
        lastSuccessAt: s.lastSuccessAt,
        lastErrorAt: s.lastErrorAt,
        budgetUtilizationPct: Number(((s.requests / s.hardLimitDaily) * 100).toFixed(2)),
      };
    });
  }

  /** Test helper */
  reset(): void {
    this.states.clear();
    this.inflight.clear();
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
