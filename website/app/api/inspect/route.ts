import { NextRequest, NextResponse } from "next/server";

export type AuthorityState = "revoked" | "active" | "unknown";
export type RiskLevel = "low" | "moderate" | "high" | "unlisted";

export interface InspectPayload {
  mint: string;
  cluster: "mainnet-beta" | "devnet";
  foundOnChain: boolean;
  isMintAccount: boolean;
  program: "spl-token" | "token-2022" | "unknown";
  decimals: number | null;
  totalSupply: string | null;
  security: {
    mintAuthority: AuthorityState;
    freezeAuthority: AuthorityState;
  };
  market: {
    dexId: string | null;
    pairUrl: string | null;
    symbol: string | null;
    name: string | null;
    priceUsd: number | null;
    marketCap: number | null;
    fdv: number | null;
    liquidityUsd: number | null;
    liquidityToMcapPct: number | null;
    volume24hUsd: number | null;
    buys24h: number | null;
    sells24h: number | null;
    pairAgeHours: number | null;
  } | null;
  score: number;
  riskLevel: RiskLevel;
  checks: Array<{
    id: string;
    status: "pass" | "warn" | "fail" | "info";
    points: number;
    maxPoints: number;
  }>;
  links: {
    solscan: string;
    dexscreener: string | null;
    rugcheck: string | null;
  };
  cached: boolean;
  checkedAt: string;
  warnings: string[];
}

const BASE58_MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const SPL_TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

const CACHE_TTL_MS = 30_000;
const cache = new Map<string, { data: InspectPayload; expiresAt: number }>();

async function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const mint = req.nextUrl.searchParams.get("mint")?.trim() || "";
  const rawCluster = req.nextUrl.searchParams.get("cluster")?.trim() || "mainnet-beta";
  const cluster: "mainnet-beta" | "devnet" =
    rawCluster === "devnet" ? "devnet" : "mainnet-beta";

  if (!BASE58_MINT_RE.test(mint)) {
    return NextResponse.json(
      { error: "Invalid Solana mint address format." },
      { status: 400 }
    );
  }

  const cacheKey = `${cluster}:${mint}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() < hit.expiresAt) {
    return NextResponse.json({ ...hit.data, cached: true });
  }

  const rpcUrl =
    cluster === "mainnet-beta"
      ? process.env.SOLANA_MAINNET_RPC_URL?.trim() || "https://api.mainnet-beta.solana.com"
      : process.env.SOLANA_DEVNET_RPC_URL?.trim() || "https://api.devnet.solana.com";

  const warnings: string[] = [];

  const [rpcRes, dexRes] = await Promise.allSettled([
    fetchWithTimeout(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getAccountInfo",
        params: [mint, { encoding: "jsonParsed" }],
      }),
    }),
    cluster === "mainnet-beta"
      ? fetchWithTimeout(
          `https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(mint)}`
        )
      : Promise.resolve(null),
  ]);

  let foundOnChain = false;
  let isMintAccount = false;
  let program: InspectPayload["program"] = "unknown";
  let decimals: number | null = null;
  let totalSupply: string | null = null;
  let mintAuthority: AuthorityState = "unknown";
  let freezeAuthority: AuthorityState = "unknown";

  if (rpcRes.status === "fulfilled" && rpcRes.value.ok) {
    const rpcJson = (await rpcRes.value.json()) as {
      result?: {
        value?: {
          owner?: string;
          data?: {
            parsed?: {
              type?: string;
              info?: {
                mintAuthority?: string | null;
                freezeAuthority?: string | null;
                supply?: string;
                decimals?: number;
              };
            };
          };
        } | null;
      };
    };

    const value = rpcJson.result?.value;
    if (value) {
      foundOnChain = true;
      if (value.owner === SPL_TOKEN_PROGRAM) program = "spl-token";
      else if (value.owner === TOKEN_2022_PROGRAM) program = "token-2022";

      const parsed = value.data?.parsed;
      const info = parsed?.info;
      if (parsed?.type === "mint" && info && typeof info.decimals === "number" && info.supply) {
        isMintAccount = true;
        decimals = info.decimals;
        mintAuthority = info.mintAuthority === null ? "revoked" : "active";
        freezeAuthority = info.freezeAuthority === null ? "revoked" : "active";
        const supplyWhole = BigInt(info.supply) / 10n ** BigInt(info.decimals);
        totalSupply = supplyWhole.toLocaleString("en-US");
      }
    }
  } else {
    warnings.push("Solana RPC unavailable or rate-limited.");
  }

  let market: InspectPayload["market"] = null;
  if (cluster === "mainnet-beta") {
    if (dexRes.status === "fulfilled" && dexRes.value && dexRes.value.ok) {
      const dexJson = (await dexRes.value.json()) as {
        pairs?: Array<{
          dexId?: string;
          url?: string;
          baseToken?: { symbol?: string; name?: string; address?: string };
          priceUsd?: string;
          marketCap?: number;
          fdv?: number;
          liquidity?: { usd?: number };
          volume?: { h24?: number };
          txns?: { h24?: { buys?: number; sells?: number } };
          pairCreatedAt?: number;
        }>;
      };

      const matching = (dexJson.pairs ?? []).filter(
        (p) => !p.baseToken?.address || p.baseToken.address === mint
      );
      const best = (matching.length > 0 ? matching : dexJson.pairs ?? []).sort(
        (a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)
      )[0];

      if (best) {
        const liquidityUsd = best.liquidity?.usd ?? null;
        const marketCap = best.marketCap ?? best.fdv ?? null;
        const liquidityToMcapPct =
          liquidityUsd !== null && marketCap && marketCap > 0
            ? Number(((liquidityUsd / marketCap) * 100).toFixed(2))
            : null;
        const pairAgeHours = best.pairCreatedAt
          ? Math.max(0, Number(((Date.now() - best.pairCreatedAt) / 3_600_000).toFixed(1)))
          : null;

        market = {
          dexId: best.dexId ?? null,
          pairUrl: best.url ?? null,
          symbol: best.baseToken?.symbol ?? null,
          name: best.baseToken?.name ?? null,
          priceUsd: best.priceUsd ? Number(best.priceUsd) : null,
          marketCap: best.marketCap ?? null,
          fdv: best.fdv ?? null,
          liquidityUsd,
          liquidityToMcapPct,
          volume24hUsd: best.volume?.h24 ?? null,
          buys24h: best.txns?.h24?.buys ?? null,
          sells24h: best.txns?.h24?.sells ?? null,
          pairAgeHours,
        };
      }
    } else {
      warnings.push("DexScreener unavailable or rate-limited.");
    }
  }

  const checks: InspectPayload["checks"] = [];
  let score = 0;

  if (mintAuthority === "revoked") {
    score += 30;
    checks.push({ id: "mint_authority", status: "pass", points: 30, maxPoints: 30 });
  } else if (mintAuthority === "active") {
    checks.push({ id: "mint_authority", status: "fail", points: 0, maxPoints: 30 });
  } else {
    checks.push({ id: "mint_authority", status: "info", points: 0, maxPoints: 30 });
  }

  if (freezeAuthority === "revoked") {
    score += 30;
    checks.push({ id: "freeze_authority", status: "pass", points: 30, maxPoints: 30 });
  } else if (freezeAuthority === "active") {
    checks.push({ id: "freeze_authority", status: "fail", points: 0, maxPoints: 30 });
  } else {
    checks.push({ id: "freeze_authority", status: "info", points: 0, maxPoints: 30 });
  }

  if (market) {
    const liqRatio = market.liquidityToMcapPct;
    if (liqRatio !== null && liqRatio >= 10) {
      score += 20;
      checks.push({ id: "liquidity_ratio", status: "pass", points: 20, maxPoints: 20 });
    } else if (liqRatio !== null && liqRatio >= 5) {
      score += 10;
      checks.push({ id: "liquidity_ratio", status: "warn", points: 10, maxPoints: 20 });
    } else {
      checks.push({ id: "liquidity_ratio", status: "fail", points: 0, maxPoints: 20 });
    }

    const age = market.pairAgeHours;
    if (age !== null && age >= 24) {
      score += 10;
      checks.push({ id: "pair_age", status: "pass", points: 10, maxPoints: 10 });
    } else if (age !== null && age >= 6) {
      score += 5;
      checks.push({ id: "pair_age", status: "warn", points: 5, maxPoints: 10 });
    } else {
      checks.push({ id: "pair_age", status: "warn", points: 0, maxPoints: 10 });
    }

    const buys = market.buys24h ?? 0;
    const sells = market.sells24h ?? 0;
    const totalTx = buys + sells;
    const sellShare = totalTx > 0 ? sells / totalTx : 0;
    if (totalTx >= 20 && sellShare <= 0.65 && sellShare >= 0.15) {
      score += 10;
      checks.push({ id: "tx_balance", status: "pass", points: 10, maxPoints: 10 });
    } else if (totalTx > 0) {
      score += 5;
      checks.push({ id: "tx_balance", status: "warn", points: 5, maxPoints: 10 });
    } else {
      checks.push({ id: "tx_balance", status: "info", points: 0, maxPoints: 10 });
    }
  } else {
    checks.push({ id: "market_listing", status: "info", points: 0, maxPoints: 40 });
  }

  let riskLevel: RiskLevel = "unlisted";
  if (isMintAccount && market) {
    riskLevel = score >= 80 ? "low" : score >= 55 ? "moderate" : "high";
  } else if (isMintAccount) {
    riskLevel = mintAuthority === "revoked" && freezeAuthority === "revoked" ? "low" : "unlisted";
  }

  const solscanSuffix = cluster === "devnet" ? "?cluster=devnet" : "";
  const payload: InspectPayload = {
    mint,
    cluster,
    foundOnChain,
    isMintAccount,
    program,
    decimals,
    totalSupply,
    security: { mintAuthority, freezeAuthority },
    market,
    score,
    riskLevel,
    checks,
    links: {
      solscan: `https://solscan.io/token/${encodeURIComponent(mint)}${solscanSuffix}`,
      dexscreener:
        market?.pairUrl ??
        (cluster === "mainnet-beta"
          ? `https://dexscreener.com/solana/${encodeURIComponent(mint)}`
          : null),
      rugcheck:
        cluster === "mainnet-beta"
          ? `https://rugcheck.xyz/tokens/${encodeURIComponent(mint)}`
          : null,
    },
    cached: false,
    checkedAt: new Date().toISOString(),
    warnings,
  };

  cache.set(cacheKey, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });
  if (cache.size > 100) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }

  return NextResponse.json(payload);
}
