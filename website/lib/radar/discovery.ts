import { budgetManager, fetchWithTimeout } from "./budget";
import { cacheGet, cacheSet } from "./cache";
import { sanitizeExternalUrl, sanitizeImageUrl } from "./validators";
import type { ApiEnvelope, ChainId } from "./types";
import { buildEnvelope } from "./token-service";

export type DiscoveryFilter = "trending" | "new_pairs" | "high_volume";

export interface DiscoveryTokenItem {
  chain: ChainId;
  address: string;
  pairAddress: string | null;
  symbol: string | null;
  name: string | null;
  logoUrl: string | null;
  dexId: string | null;
  priceUsd: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  fdv: number | null;
  marketCap: number | null;
  priceChange24h: number | null;
  pairCreatedAt: string | null;
  pairUrl: string | null;
  source: string;
  criteriaNote: string;
}

export interface OhlcvCandle {
  time: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ChartPayload {
  poolAddress: string;
  timeframe: string;
  candles: OhlcvCandle[];
  source: string;
}

interface GeckoPoolItem {
  id?: string;
  attributes?: {
    name?: string;
    address?: string;
    base_token_price_usd?: string;
    fdv_usd?: string;
    market_cap_usd?: string | null;
    reserve_in_usd?: string;
    volume_usd?: { h24?: string };
    price_change_percentage?: { h24?: string };
    pool_created_at?: string;
  };
  relationships?: {
    base_token?: { data?: { id?: string } };
    dex?: { data?: { id?: string } };
  };
}

function parseNum(v?: string | null): number | null {
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function mapGeckoPool(pool: GeckoPoolItem, filter: DiscoveryFilter): DiscoveryTokenItem | null {
  const rawBaseId = pool.relationships?.base_token?.data?.id ?? "";
  const address = rawBaseId.startsWith("solana_") ? rawBaseId.slice("solana_".length) : "";
  if (!address) return null;

  const attr = pool.attributes;
  const namePart = attr?.name?.split("/")?.[0]?.trim() || null;
  const pairAddress = attr?.address ?? null;
  const criteriaNote =
    filter === "new_pairs"
      ? "Ordered by newest Solana pools reported by GeckoTerminal."
      : filter === "high_volume"
        ? "Ordered by highest 24h USD trading volume reported by GeckoTerminal."
        : "Ordered by GeckoTerminal trending pools metric (non-promotional).";

  return {
    chain: "solana",
    address,
    pairAddress,
    symbol: namePart ? namePart.slice(0, 24) : null,
    name: namePart ? namePart.slice(0, 48) : null,
    logoUrl: null,
    dexId: pool.relationships?.dex?.data?.id ?? null,
    priceUsd: parseNum(attr?.base_token_price_usd),
    liquidityUsd: parseNum(attr?.reserve_in_usd),
    volume24hUsd: parseNum(attr?.volume_usd?.h24),
    fdv: parseNum(attr?.fdv_usd),
    marketCap: parseNum(attr?.market_cap_usd),
    priceChange24h: parseNum(attr?.price_change_percentage?.h24),
    pairCreatedAt: attr?.pool_created_at ?? null,
    pairUrl: pairAddress
      ? sanitizeExternalUrl(`https://www.geckoterminal.com/solana/pools/${encodeURIComponent(pairAddress)}`)
      : null,
    source: "geckoterminal",
    criteriaNote,
  };
}

export async function fetchDiscoveryTokens(
  filter: DiscoveryFilter,
  limit = 20
): Promise<ApiEnvelope<DiscoveryTokenItem[]>> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  const cacheKey = `v1:discovery:solana:${filter}`;
  const cached = await cacheGet<DiscoveryTokenItem[]>(cacheKey);

  if (cached && !cached.stale) {
    return buildEnvelope({
      ok: true,
      chain: "solana",
      data: cached.value.slice(0, safeLimit),
      source: ["geckoterminal"],
      status: "cached",
      cached: true,
      coverage: 1,
    });
  }

  return budgetManager.coalesce(cacheKey, async () => {
    const endpoint =
      filter === "new_pairs"
        ? "https://api.geckoterminal.com/api/v2/networks/solana/new_pools?page=1"
        : filter === "high_volume"
          ? "https://api.geckoterminal.com/api/v2/networks/solana/pools?sort=h24_volume_usd_desc&page=1"
          : "https://api.geckoterminal.com/api/v2/networks/solana/trending_pools?page=1";

    const gate = budgetManager.canCall("geckoterminal");
    if (gate.allowed) {
      budgetManager.recordAttempt("geckoterminal", 1);
      try {
        const res = await fetchWithTimeout(endpoint, {
          headers: { Accept: "application/json" },
        });
        if (res.ok) {
          budgetManager.recordSuccess("geckoterminal");
          const json = (await res.json()) as { data?: GeckoPoolItem[] };
          const items: DiscoveryTokenItem[] = [];
          const seen = new Set<string>();
          for (const pool of json.data ?? []) {
            const mapped = mapGeckoPool(pool, filter);
            if (!mapped || seen.has(mapped.address)) continue;
            seen.add(mapped.address);
            items.push(mapped);
          }
          await cacheSet(cacheKey, items, 180, 600);
          return buildEnvelope({
            ok: true,
            chain: "solana",
            data: items.slice(0, safeLimit),
            source: ["geckoterminal"],
            status: "fresh",
            coverage: items.length > 0 ? 1 : 0,
          });
        }
        budgetManager.recordError("geckoterminal");
      } catch {
        budgetManager.recordError("geckoterminal");
      }
    }

    if (cached) {
      return buildEnvelope({
        ok: true,
        chain: "solana",
        data: cached.value.slice(0, safeLimit),
        source: ["geckoterminal"],
        status: "stale",
        cached: true,
        stale: true,
        coverage: 1,
        warnings: ["Serving cached discovery snapshot due to upstream rate limit."],
      });
    }

    // Fallback to DexScreener latest profiles when GeckoTerminal is rate-limited
    const dexGate = budgetManager.canCall("dexscreener");
    if (dexGate.allowed) {
      budgetManager.recordAttempt("dexscreener", 1);
      try {
        const res = await fetchWithTimeout(
          "https://api.dexscreener.com/token-profiles/latest/v1"
        );
        if (res.ok) {
          budgetManager.recordSuccess("dexscreener");
          const json = (await res.json()) as Array<{
            chainId?: string;
            tokenAddress?: string;
            icon?: string;
            description?: string;
            url?: string;
          }>;
          const items: DiscoveryTokenItem[] = [];
          const seen = new Set<string>();
          for (const p of json) {
            if (p.chainId !== "solana" || !p.tokenAddress || seen.has(p.tokenAddress)) continue;
            seen.add(p.tokenAddress);
            items.push({
              chain: "solana",
              address: p.tokenAddress,
              pairAddress: null,
              symbol: null,
              name: p.description ? p.description.slice(0, 36) : null,
              logoUrl: sanitizeImageUrl(p.icon),
              dexId: null,
              priceUsd: null,
              liquidityUsd: null,
              volume24hUsd: null,
              fdv: null,
              marketCap: null,
              priceChange24h: null,
              pairCreatedAt: null,
              pairUrl: sanitizeExternalUrl(p.url),
              source: "dexscreener",
              criteriaNote: "Fallback: recently updated Solana token profiles on DexScreener.",
            });
          }
          await cacheSet(cacheKey, items, 90, 300);
          return buildEnvelope({
            ok: true,
            chain: "solana",
            data: items.slice(0, safeLimit),
            source: ["dexscreener"],
            status: "partial",
            coverage: 0.4,
            warnings: ["GeckoTerminal unavailable; showing recently updated DexScreener profiles."],
          });
        }
        budgetManager.recordError("dexscreener");
      } catch {
        budgetManager.recordError("dexscreener");
      }
    }

    return buildEnvelope<DiscoveryTokenItem[]>({
      ok: false,
      chain: "solana",
      data: null,
      source: [],
      status: "unavailable",
      coverage: 0,
      errors: [{ code: "PROVIDER_UNAVAILABLE", message: "Discovery providers are temporarily unavailable." }],
    });
  });
}

const TF_MAP: Record<string, { path: string; aggregate: number; ttl: number }> = {
  "5m": { path: "minute", aggregate: 5, ttl: 120 },
  "15m": { path: "minute", aggregate: 15, ttl: 180 },
  "1h": { path: "hour", aggregate: 1, ttl: 300 },
  "6h": { path: "hour", aggregate: 6, ttl: 600 },
  "24h": { path: "day", aggregate: 1, ttl: 900 },
};

export function isSupportedTimeframe(tf: string): boolean {
  return tf in TF_MAP;
}

export async function fetchGeckoTopPoolForMint(mintAddress: string): Promise<string | null> {
  const cacheKey = `v1:gecko-top-pool:solana:${mintAddress}`;
  const cached = await cacheGet<string>(cacheKey);
  if (cached?.value) return cached.value;

  const gate = budgetManager.canCall("geckoterminal");
  if (!gate.allowed) return null;

  budgetManager.recordAttempt("geckoterminal", 1);
  try {
    const url = `https://api.geckoterminal.com/api/v2/networks/solana/tokens/${encodeURIComponent(mintAddress)}/pools?page=1`;
    const res = await fetchWithTimeout(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      budgetManager.recordError("geckoterminal");
      return null;
    }
    budgetManager.recordSuccess("geckoterminal");
    const json = (await res.json()) as { data?: GeckoPoolItem[] };
    const pools = json.data ?? [];
    const top = pools
      .filter((p) => typeof p.attributes?.address === "string" && p.attributes.address.length > 0)
      .sort((a, b) => (parseNum(b.attributes?.reserve_in_usd) ?? 0) - (parseNum(a.attributes?.reserve_in_usd) ?? 0))[0];
    const poolAddr = top?.attributes?.address ?? null;
    if (poolAddr) {
      await cacheSet(cacheKey, poolAddr, 600, 1800);
    }
    return poolAddr;
  } catch {
    budgetManager.recordError("geckoterminal");
    return null;
  }
}

export async function fetchTokenOhlcv(
  poolAddress: string,
  timeframe: string
): Promise<ApiEnvelope<ChartPayload>> {
  const cfg = TF_MAP[timeframe] ?? TF_MAP["1h"];
  const tfKey = timeframe in TF_MAP ? timeframe : "1h";
  const cacheKey = `v1:ohlcv:solana:${poolAddress}:${tfKey}`;
  const cached = await cacheGet<ChartPayload>(cacheKey);

  if (cached && !cached.stale) {
    return buildEnvelope({
      ok: true,
      chain: "solana",
      data: cached.value,
      source: ["geckoterminal"],
      status: "cached",
      cached: true,
      coverage: 1,
    });
  }

  const gate = budgetManager.canCall("geckoterminal");
  if (!gate.allowed) {
    if (cached) {
      return buildEnvelope({
        ok: true,
        chain: "solana",
        data: cached.value,
        source: ["geckoterminal"],
        status: "stale",
        cached: true,
        stale: true,
        coverage: 1,
        warnings: ["Serving cached chart data due to rate limit."],
      });
    }
    return buildEnvelope<ChartPayload>({
      ok: false,
      chain: "solana",
      data: null,
      source: [],
      status: "unavailable",
      coverage: 0,
      errors: [{ code: "RATE_LIMITED", message: "Chart provider rate limit reached." }],
    });
  }

  budgetManager.recordAttempt("geckoterminal", 1);
  try {
    const url = `https://api.geckoterminal.com/api/v2/networks/solana/pools/${encodeURIComponent(poolAddress)}/ohlcv/${cfg.path}?aggregate=${cfg.aggregate}&limit=100`;
    const res = await fetchWithTimeout(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      budgetManager.recordError("geckoterminal");
      return buildEnvelope<ChartPayload>({
        ok: false,
        chain: "solana",
        data: null,
        source: ["geckoterminal"],
        status: "unavailable",
        coverage: 0,
        errors: [{ code: "PROVIDER_UNAVAILABLE", message: "Historical candles are unavailable for this pair." }],
      });
    }

    budgetManager.recordSuccess("geckoterminal");
    const json = (await res.json()) as {
      data?: {
        attributes?: {
          ohlcv_list?: Array<[number, number, number, number, number, number]>;
        };
      };
    };

    const rawList = json.data?.attributes?.ohlcv_list ?? [];
    const candles: OhlcvCandle[] = rawList
      .map((row) => ({
        time: Math.floor(Number(row[0])),
        open: Number(row[1]),
        high: Number(row[2]),
        low: Number(row[3]),
        close: Number(row[4]),
        volume: Number(row[5]),
      }))
      .filter((c) => Number.isFinite(c.time) && Number.isFinite(c.close))
      .sort((a, b) => a.time - b.time);

    // Deduplicate identical timestamps
    const deduped: OhlcvCandle[] = [];
    for (const c of candles) {
      if (deduped.length === 0 || deduped[deduped.length - 1].time !== c.time) {
        deduped.push(c);
      }
    }

    const payload: ChartPayload = {
      poolAddress,
      timeframe: tfKey,
      candles: deduped,
      source: "geckoterminal",
    };
    await cacheSet(cacheKey, payload, cfg.ttl, cfg.ttl * 2);

    return buildEnvelope({
      ok: true,
      chain: "solana",
      data: payload,
      source: ["geckoterminal"],
      status: "fresh",
      coverage: deduped.length > 0 ? 1 : 0,
    });
  } catch {
    budgetManager.recordError("geckoterminal");
    return buildEnvelope<ChartPayload>({
      ok: false,
      chain: "solana",
      data: null,
      source: ["geckoterminal"],
      status: "unavailable",
      coverage: 0,
      errors: [{ code: "PROVIDER_UNAVAILABLE", message: "Unable to load chart candles." }],
    });
  }
}
