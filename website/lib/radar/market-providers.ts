import { budgetManager, fetchWithTimeout } from "./budget";
import { sanitizeExternalUrl, sanitizeImageUrl } from "./validators";
import type {
  ChainId,
  NormalizedResult,
  SearchTokenHit,
  TokenMarketInfo,
} from "./types";

interface DexPair {
  chainId?: string;
  dexId?: string;
  pairAddress?: string;
  url?: string;
  baseToken?: { symbol?: string; name?: string; address?: string };
  info?: { imageUrl?: string };
  priceUsd?: string;
  marketCap?: number;
  fdv?: number;
  liquidity?: { usd?: number };
  volume?: { h24?: number };
  priceChange?: { m5?: number; h1?: number; h6?: number; h24?: number };
  txns?: { h24?: { buys?: number; sells?: number } };
  pairCreatedAt?: number;
}

function buildMarketFromDexPair(pair: DexPair, fetchedAt: string): TokenMarketInfo {
  const liquidityUsd =
    typeof pair.liquidity?.usd === "number" ? pair.liquidity.usd : null;
  const realMarketCap = typeof pair.marketCap === "number" ? pair.marketCap : null;
  const fdv = typeof pair.fdv === "number" ? pair.fdv : null;
  const denom = realMarketCap ?? fdv;
  const ratioUsesFdv = realMarketCap === null && fdv !== null;
  const liquidityToMcapPct =
    liquidityUsd !== null && denom !== null && denom > 0
      ? Number(((liquidityUsd / denom) * 100).toFixed(2))
      : null;

  const pairAgeHours =
    typeof pair.pairCreatedAt === "number"
      ? Math.max(0, Number(((Date.now() - pair.pairCreatedAt) / 3_600_000).toFixed(1)))
      : null;

  return {
    dexId: pair.dexId ?? null,
    pairAddress: pair.pairAddress ?? null,
    baseTokenAddress: pair.baseToken?.address ?? null,
    pairUrl: sanitizeExternalUrl(pair.url),
    symbol: pair.baseToken?.symbol ? pair.baseToken.symbol.slice(0, 32) : null,
    name: pair.baseToken?.name ? pair.baseToken.name.slice(0, 64) : null,
    logoUrl: sanitizeImageUrl(pair.info?.imageUrl),
    priceUsd:
      pair.priceUsd && Number.isFinite(Number(pair.priceUsd))
        ? Number(pair.priceUsd)
        : null,
    marketCap: realMarketCap,
    fdv,
    ratioUsesFdv,
    liquidityUsd,
    liquidityToMcapPct,
    volume24hUsd: typeof pair.volume?.h24 === "number" ? pair.volume.h24 : null,
    priceChange5m:
      typeof pair.priceChange?.m5 === "number" ? pair.priceChange.m5 : null,
    priceChange1h:
      typeof pair.priceChange?.h1 === "number" ? pair.priceChange.h1 : null,
    priceChange6h:
      typeof pair.priceChange?.h6 === "number" ? pair.priceChange.h6 : null,
    priceChange24h:
      typeof pair.priceChange?.h24 === "number" ? pair.priceChange.h24 : null,
    buys24h: typeof pair.txns?.h24?.buys === "number" ? pair.txns.h24.buys : null,
    sells24h: typeof pair.txns?.h24?.sells === "number" ? pair.txns.h24.sells : null,
    pairAgeHours,
    source: "dexscreener",
    fetchedAt,
  };
}

async function fetchFromGeckoTerminal(
  address: string,
  fetchedAt: string
): Promise<TokenMarketInfo | null> {
  const gate = budgetManager.canCall("geckoterminal");
  if (!gate.allowed) return null;

  budgetManager.recordAttempt("geckoterminal", 1);
  try {
    const res = await fetchWithTimeout(
      `https://api.geckoterminal.com/api/v2/networks/solana/tokens/${encodeURIComponent(address)}`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) {
      budgetManager.recordError("geckoterminal");
      return null;
    }
    const json = (await res.json()) as {
      data?: {
        attributes?: {
          symbol?: string;
          name?: string;
          image_url?: string;
          price_usd?: string;
          fdv_usd?: string;
          market_cap_usd?: string | null;
          total_reserve_in_usd?: string;
          volume_usd?: { h24?: string };
        };
      };
    };
    const attr = json.data?.attributes;
    if (!attr) {
      budgetManager.recordSuccess("geckoterminal");
      return null;
    }

    budgetManager.recordSuccess("geckoterminal");
    const parseNum = (v?: string | null) => {
      if (!v) return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };

    const realMarketCap = parseNum(attr.market_cap_usd);
    const fdv = parseNum(attr.fdv_usd);
    const liquidityUsd = parseNum(attr.total_reserve_in_usd);
    const denom = realMarketCap ?? fdv;
    const ratioUsesFdv = realMarketCap === null && fdv !== null;

    return {
      dexId: null,
      pairAddress: null,
      pairUrl: sanitizeExternalUrl(
        `https://www.geckoterminal.com/solana/tokens/${encodeURIComponent(address)}`
      ),
      symbol: attr.symbol ? attr.symbol.slice(0, 32) : null,
      name: attr.name ? attr.name.slice(0, 64) : null,
      logoUrl: sanitizeImageUrl(attr.image_url),
      priceUsd: parseNum(attr.price_usd),
      marketCap: realMarketCap,
      fdv,
      ratioUsesFdv,
      liquidityUsd,
      liquidityToMcapPct:
        liquidityUsd !== null && denom !== null && denom > 0
          ? Number(((liquidityUsd / denom) * 100).toFixed(2))
          : null,
      volume24hUsd: parseNum(attr.volume_usd?.h24),
      priceChange5m: null,
      priceChange1h: null,
      priceChange6h: null,
      priceChange24h: null,
      buys24h: null,
      sells24h: null,
      pairAgeHours: null,
      source: "geckoterminal",
      fetchedAt,
    };
  } catch {
    budgetManager.recordError("geckoterminal");
    return null;
  }
}

export async function fetchTokenMarket(
  chain: ChainId,
  address: string
): Promise<NormalizedResult<TokenMarketInfo>> {
  const fetchedAt = new Date().toISOString();
  if (chain === "solana-devnet") {
    return {
      data: null,
      chain,
      source: "none",
      fetchedAt,
      stale: false,
      cached: false,
      coverage: 0,
      warnings: ["Market data is not available on Solana Devnet."],
    };
  }

  const warnings: string[] = [];

  // Primary: DexScreener
  const dexGate = budgetManager.canCall("dexscreener");
  if (dexGate.allowed) {
    budgetManager.recordAttempt("dexscreener", 1);
    try {
      const res = await fetchWithTimeout(
        `https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(address)}`
      );
      if (res.ok) {
        budgetManager.recordSuccess("dexscreener");
        const json = (await res.json()) as { pairs?: DexPair[] };
        const solanaPairs = (json.pairs ?? []).filter(
          (p) => !p.chainId || p.chainId === "solana"
        );
        const matching = solanaPairs.filter(
          (p) => !p.baseToken?.address || p.baseToken.address === address
        );
        const best = (matching.length > 0 ? matching : solanaPairs).sort(
          (a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)
        )[0];

        if (!best) {
          // If the user pasted a DEX Pair Address instead of a Token Mint Address,
          // resolve it via DexScreener's /pairs/solana/{pairAddress} endpoint!
          try {
            const pairRes = await fetchWithTimeout(
              `https://api.dexscreener.com/latest/dex/pairs/solana/${encodeURIComponent(address)}`
            );
            if (pairRes.ok) {
              const pairJson = (await pairRes.json()) as { pairs?: DexPair[]; pair?: DexPair | null };
              const resolvedPair = pairJson.pairs?.[0] ?? pairJson.pair ?? null;
              if (resolvedPair && resolvedPair.baseToken?.address) {
                return {
                  data: buildMarketFromDexPair(resolvedPair, fetchedAt),
                  chain,
                  source: "dexscreener",
                  fetchedAt,
                  stale: false,
                  cached: false,
                  coverage: 1,
                  warnings: ["Resolved from DEX Pair Address to its base token."],
                };
              }
            }
          } catch {
            // Fall through cleanly if pair lookup fails
          }

          return {
            data: null,
            chain,
            source: "dexscreener",
            fetchedAt,
            stale: false,
            cached: false,
            coverage: 0,
            warnings,
          };
        }

        return {
          data: buildMarketFromDexPair(best, fetchedAt),
          chain,
          source: "dexscreener",
          fetchedAt,
          stale: false,
          cached: false,
          coverage: 1,
          warnings,
        };
      } else {
        budgetManager.recordError("dexscreener");
        warnings.push(`dexscreener returned HTTP ${res.status}.`);
      }
    } catch {
      budgetManager.recordError("dexscreener");
      warnings.push("dexscreener unreachable or timed out.");
    }
  } else {
    warnings.push(`dexscreener skipped (${dexGate.reason}).`);
  }

  // Fallback: GeckoTerminal
  const geckoData = await fetchFromGeckoTerminal(address, fetchedAt);
  if (geckoData) {
    return {
      data: geckoData,
      chain,
      source: "geckoterminal",
      fetchedAt,
      stale: false,
      cached: false,
      coverage: 0.7,
      warnings,
    };
  }

  return {
    data: null,
    chain,
    source: "none",
    fetchedAt,
    stale: false,
    cached: false,
    coverage: 0,
    warnings: [...warnings, "No market data provider succeeded."],
    errorCode: "PROVIDER_UNAVAILABLE",
  };
}

export async function searchSolanaTokens(
  query: string
): Promise<NormalizedResult<SearchTokenHit[]>> {
  const fetchedAt = new Date().toISOString();
  const gate = budgetManager.canCall("dexscreener");
  if (!gate.allowed) {
    return {
      data: null,
      chain: "solana",
      source: "none",
      fetchedAt,
      stale: false,
      cached: false,
      coverage: 0,
      warnings: [`dexscreener skipped (${gate.reason}).`],
      errorCode: gate.reason === "budget_exhausted" ? "BUDGET_EXHAUSTED" : "PROVIDER_UNAVAILABLE",
    };
  }

  budgetManager.recordAttempt("dexscreener", 1);
  try {
    const res = await fetchWithTimeout(
      `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(query)}`
    );
    if (!res.ok) {
      budgetManager.recordError("dexscreener");
      return {
        data: null,
        chain: "solana",
        source: "dexscreener",
        fetchedAt,
        stale: false,
        cached: false,
        coverage: 0,
        warnings: [`dexscreener search returned HTTP ${res.status}.`],
        errorCode: res.status === 429 ? "RATE_LIMITED" : "PROVIDER_UNAVAILABLE",
      };
    }

    budgetManager.recordSuccess("dexscreener");
    const json = (await res.json()) as { pairs?: DexPair[] };
    const seenMints = new Set<string>();
    const hits: SearchTokenHit[] = [];

    for (const pair of json.pairs ?? []) {
      if (pair.chainId !== "solana") continue;
      const addr = pair.baseToken?.address;
      if (!addr || seenMints.has(addr)) continue;
      seenMints.add(addr);
      hits.push({
        chain: "solana",
        address: addr,
        pairAddress: pair.pairAddress ?? null,
        symbol: pair.baseToken?.symbol ? pair.baseToken.symbol.slice(0, 32) : null,
        name: pair.baseToken?.name ? pair.baseToken.name.slice(0, 64) : null,
        dexId: pair.dexId ?? null,
        priceUsd:
          pair.priceUsd && Number.isFinite(Number(pair.priceUsd))
            ? Number(pair.priceUsd)
            : null,
        liquidityUsd:
          typeof pair.liquidity?.usd === "number" ? pair.liquidity.usd : null,
        volume24hUsd:
          typeof pair.volume?.h24 === "number" ? pair.volume.h24 : null,
        pairUrl: sanitizeExternalUrl(pair.url),
        source: "dexscreener",
      });
      if (hits.length >= 20) break;
    }

    return {
      data: hits,
      chain: "solana",
      source: "dexscreener",
      fetchedAt,
      stale: false,
      cached: false,
      coverage: 1,
      warnings: [],
    };
  } catch {
    budgetManager.recordError("dexscreener");
    return {
      data: null,
      chain: "solana",
      source: "dexscreener",
      fetchedAt,
      stale: false,
      cached: false,
      coverage: 0,
      warnings: ["dexscreener search unreachable or timed out."],
      errorCode: "PROVIDER_UNAVAILABLE",
    };
  }
}
