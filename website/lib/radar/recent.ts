/**
 * Stores recently viewed tokens strictly in browser localStorage ($0 server cost).
 */
export interface RecentTokenItem {
  chain: "solana" | "solana-devnet";
  address: string;
  symbol?: string | null;
  name?: string | null;
  viewedAt: string;
}

const STORAGE_KEY = "falqo-radar-recent-v1";
const MAX_ITEMS = 8;

export function loadRecentTokens(): RecentTokenItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as RecentTokenItem[]) : [];
  } catch {
    return [];
  }
}

export function recordRecentToken(item: RecentTokenItem): void {
  if (typeof window === "undefined") return;
  try {
    const existing = loadRecentTokens().filter(
      (x) => !(x.chain === item.chain && x.address === item.address)
    );
    const next = [item, ...existing].slice(0, MAX_ITEMS);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}
