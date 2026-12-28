import { NextResponse } from "next/server";

export interface TokenStatsPayload {
  status: "pre_launch" | "live" | "degraded";
  cluster: string;
  mintAddress: string | null;
  priceUsd: number | null;
  marketCap: number | null;
  fdv: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  priceChange24h: number | null;
  buys24h: number | null;
  sells24h: number | null;
  holders: number | null;
  totalSupply: string | null;
  dexUrl: string | null;
  security: {
    mintAuthority: "revoked" | "active" | "unknown" | "pending";
    freezeAuthority: "revoked" | "active" | "unknown" | "pending";
    metadataMutable: "locked" | "mutable" | "unknown" | "pending";
    liquidityProtection: "platform_managed" | "unknown" | "pending";
  };
  cached: boolean;
  lastUpdated: string;
  error?: string;
}

const CACHE_TTL_MS = 60_000;
let cachedResponse: { data: TokenStatsPayload; expiresAt: number } | null = null;

async function fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  const mint = process.env.NEXT_PUBLIC_FALQO_MINT?.trim() || "";
  const cluster = process.env.NEXT_PUBLIC_SOLANA_CLUSTER?.trim() || "devnet";
  const nowIso = new Date().toISOString();

  if (!mint) {
    const preLaunch: TokenStatsPayload = {
      status: "pre_launch",
      cluster,
      mintAddress: null,
      priceUsd: null,
      marketCap: null,
      fdv: null,
      liquidityUsd: null,
      volume24hUsd: null,
      priceChange24h: null,
      buys24h: null,
      sells24h: null,
      holders: null,
      totalSupply: "1,000,000,000 (Planned)",
      dexUrl: null,
      security: {
        mintAuthority: "pending",
        freezeAuthority: "pending",
        metadataMutable: "pending",
        liquidityProtection: "pending",
      },
      cached: false,
      lastUpdated: nowIso,
    };
    return NextResponse.json(preLaunch, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
    });
  }

  if (cachedResponse && Date.now() < cachedResponse.expiresAt) {
    return NextResponse.json({ ...cachedResponse.data, cached: true });
  }

  try {
    const rpcUrl =
      process.env.SOLANA_RPC_URL?.trim() ||
      (cluster === "mainnet-beta"
        ? "https://api.mainnet-beta.solana.com"
        : "https://api.devnet.solana.com");

    const [dexRes, rpcRes] = await Promise.allSettled([
      fetchWithTimeout(`https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(mint)}`),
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
    ]);

    let priceUsd: number | null = null;
    let marketCap: number | null = null;
    let fdv: number | null = null;
    let liquidityUsd: number | null = null;
    let volume24hUsd: number | null = null;
    let priceChange24h: number | null = null;
    let buys24h: number | null = null;
    let sells24h: number | null = null;
    let dexUrl: string | null = null;
    let errors: string[] = [];

    if (dexRes.status === "fulfilled" && dexRes.value.ok) {
      const dexJson = (await dexRes.value.json()) as {
        pairs?: Array<{
          priceUsd?: string;
          marketCap?: number;
          fdv?: number;
          liquidity?: { usd?: number };
          volume?: { h24?: number };
          priceChange?: { h24?: number };
          txns?: { h24?: { buys?: number; sells?: number } };
          url?: string;
        }>;
      };
      const pair = dexJson.pairs?.[0];
      if (pair) {
        priceUsd = pair.priceUsd ? Number(pair.priceUsd) : null;
        marketCap = pair.marketCap ?? null;
        fdv = pair.fdv ?? null;
        liquidityUsd = pair.liquidity?.usd ?? null;
        volume24hUsd = pair.volume?.h24 ?? null;
        priceChange24h = pair.priceChange?.h24 ?? null;
        buys24h = pair.txns?.h24?.buys ?? null;
        sells24h = pair.txns?.h24?.sells ?? null;
        dexUrl = pair.url ?? null;
      }
    } else {
      errors.push("DexScreener unavailable or rate-limited");
    }

    let mintAuthority: TokenStatsPayload["security"]["mintAuthority"] = "unknown";
    let freezeAuthority: TokenStatsPayload["security"]["freezeAuthority"] = "unknown";
    let totalSupply: string | null = null;

    if (rpcRes.status === "fulfilled" && rpcRes.value.ok) {
      const rpcJson = (await rpcRes.value.json()) as {
        result?: {
          value?: {
            data?: {
              parsed?: {
                info?: {
                  mintAuthority: string | null;
                  freezeAuthority: string | null;
                  supply: string;
                  decimals: number;
                };
              };
            };
          };
        };
      };
      const info = rpcJson.result?.value?.data?.parsed?.info;
      if (info) {
        mintAuthority = info.mintAuthority === null ? "revoked" : "active";
        freezeAuthority = info.freezeAuthority === null ? "revoked" : "active";
        const supplyWhole = BigInt(info.supply) / 10n ** BigInt(info.decimals);
        totalSupply = supplyWhole.toLocaleString("en-US");
      }
    } else {
      errors.push("Solana RPC unavailable or rate-limited");
    }

    const payload: TokenStatsPayload = {
      status: errors.length > 0 ? "degraded" : "live",
      cluster,
      mintAddress: mint,
      priceUsd,
      marketCap,
      fdv,
      liquidityUsd,
      volume24hUsd,
      priceChange24h,
      buys24h,
      sells24h,
      holders: null,
      totalSupply,
      dexUrl,
      security: {
        mintAuthority,
        freezeAuthority,
        metadataMutable: "unknown",
        liquidityProtection: "platform_managed",
      },
      cached: false,
      lastUpdated: nowIso,
      error: errors.length > 0 ? errors.join("; ") : undefined,
    };

    cachedResponse = { data: payload, expiresAt: Date.now() + CACHE_TTL_MS };
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        status: "degraded",
        cluster,
        mintAddress: mint,
        priceUsd: null,
        marketCap: null,
        fdv: null,
        liquidityUsd: null,
        volume24hUsd: null,
        priceChange24h: null,
        buys24h: null,
        sells24h: null,
        holders: null,
        totalSupply: null,
        dexUrl: null,
        security: {
          mintAuthority: "unknown",
          freezeAuthority: "unknown",
          metadataMutable: "unknown",
          liquidityProtection: "unknown",
        },
        cached: false,
        lastUpdated: nowIso,
        error: err instanceof Error ? err.message : "Unexpected API failure",
      } satisfies TokenStatsPayload,
      { status: 503 }
    );
  }
}
