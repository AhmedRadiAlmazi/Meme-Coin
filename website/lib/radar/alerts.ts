export type AlertCondition = "price_above" | "price_below" | "liquidity_below";

export interface LocalAlertRule {
  id: string;
  chain: "solana" | "solana-devnet";
  address: string;
  symbol?: string | null;
  condition: AlertCondition;
  threshold: number;
  enabled: boolean;
  triggered: boolean;
  lastCheckedAt: string | null;
  lastObservedValue: number | null;
  createdAt: string;
}

const STORAGE_KEY = "falqo-radar-alerts-v1";

export function loadAlerts(): LocalAlertRule[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LocalAlertRule[]) : [];
  } catch {
    return [];
  }
}

export function saveAlerts(rules: LocalAlertRule[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // Ignore storage errors
  }
}

export function evaluateAlertRule(
  rule: LocalAlertRule,
  priceUsd: number | null,
  liquidityUsd: number | null
): { triggered: boolean; observed: number | null } {
  if (!rule.enabled) return { triggered: false, observed: null };
  if (rule.condition === "price_above" && priceUsd !== null) {
    return { triggered: priceUsd >= rule.threshold, observed: priceUsd };
  }
  if (rule.condition === "price_below" && priceUsd !== null) {
    return { triggered: priceUsd <= rule.threshold, observed: priceUsd };
  }
  if (rule.condition === "liquidity_below" && liquidityUsd !== null) {
    return { triggered: liquidityUsd <= rule.threshold, observed: liquidityUsd };
  }
  return { triggered: false, observed: null };
}
