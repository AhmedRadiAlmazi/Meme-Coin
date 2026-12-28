export interface WatchlistEntry {
  chain: "solana" | "solana-devnet";
  address: string;
  symbol?: string | null;
  name?: string | null;
  addedAt: string;
}

export interface WatchlistGroup {
  id: string;
  name: string;
  items: WatchlistEntry[];
}

const STORAGE_KEY = "falqo-radar-watchlists-v1";

function defaultGroups(): WatchlistGroup[] {
  return [
    {
      id: "default",
      name: "My Watchlist",
      items: [],
    },
  ];
}

export function loadWatchlists(): WatchlistGroup[] {
  if (typeof window === "undefined") return defaultGroups();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultGroups();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return defaultGroups();
    return parsed as WatchlistGroup[];
  } catch {
    return defaultGroups();
  }
}

export function saveWatchlists(groups: WatchlistGroup[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleWatchlistItem(entry: WatchlistEntry, groupId = "default"): WatchlistGroup[] {
  const groups = loadWatchlists();
  let target = groups.find((g) => g.id === groupId) ?? groups[0];
  if (!target) {
    target = { id: "default", name: "My Watchlist", items: [] };
    groups.push(target);
  }
  const idx = target.items.findIndex(
    (i) => i.chain === entry.chain && i.address === entry.address
  );
  if (idx >= 0) {
    target.items.splice(idx, 1);
  } else {
    target.items.unshift(entry);
  }
  saveWatchlists(groups);
  return groups;
}

export function isInWatchlist(chain: string, address: string): boolean {
  return loadWatchlists().some((g) =>
    g.items.some((i) => i.chain === chain && i.address === address)
  );
}
