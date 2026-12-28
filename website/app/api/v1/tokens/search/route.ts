import { NextRequest, NextResponse } from "next/server";
import { cacheGet, cacheSet } from "@/lib/radar/cache";
import { searchSolanaTokens } from "@/lib/radar/market-providers";
import { buildEnvelope } from "@/lib/radar/token-service";
import {
  isValidSolanaAddress,
  parseChainId,
  sanitizeSearchQuery,
} from "@/lib/radar/validators";
import type { SearchTokenHit } from "@/lib/radar/types";

export async function GET(req: NextRequest) {
  const rawQuery = req.nextUrl.searchParams.get("q");
  const query = sanitizeSearchQuery(rawQuery);
  const chain = parseChainId(req.nextUrl.searchParams.get("chain") ?? "solana");

  if (!chain) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain: "solana",
        data: null,
        source: [],
        status: "unavailable",
        errors: [{ code: "INVALID_INPUT", message: "Unsupported chain." }],
      }),
      { status: 400 }
    );
  }

  if (query.length < 2) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain,
        data: null,
        source: [],
        status: "unavailable",
        errors: [
          { code: "INVALID_INPUT", message: "Query must be at least 2 characters." },
        ],
      }),
      { status: 400 }
    );
  }

  // Exact Solana mint shortcut without extra search overhead
  if (isValidSolanaAddress(query)) {
    const direct: SearchTokenHit[] = [
      {
        chain,
        address: query,
        pairAddress: null,
        symbol: null,
        name: null,
        dexId: null,
        priceUsd: null,
        liquidityUsd: null,
        volume24hUsd: null,
        pairUrl: null,
        source: "direct-address",
      },
    ];
    return NextResponse.json(
      buildEnvelope({
        ok: true,
        chain,
        data: direct,
        source: ["direct-address"],
        status: "fresh",
        coverage: 1,
      })
    );
  }

  if (chain === "solana-devnet") {
    return NextResponse.json(
      buildEnvelope({
        ok: true,
        chain,
        data: [],
        source: ["none"],
        status: "fresh",
        warnings: ["Text search is only supported on Solana Mainnet; paste a Devnet Mint address directly."],
      })
    );
  }

  const cacheKey = `v1:search:${chain}:${query.toLowerCase()}`;
  const cached = await cacheGet<SearchTokenHit[]>(cacheKey);
  if (cached && !cached.stale) {
    return NextResponse.json(
      buildEnvelope({
        ok: true,
        chain,
        data: cached.value,
        source: ["dexscreener"],
        status: "cached",
        cached: true,
        coverage: 1,
      }),
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
    );
  }

  const res = await searchSolanaTokens(query);
  if (!res.data) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain,
        data: null,
        source: [res.source],
        status: "unavailable",
        warnings: res.warnings,
        errors: [
          {
            code: res.errorCode ?? "PROVIDER_UNAVAILABLE",
            message: "Token search is temporarily unavailable.",
          },
        ],
      }),
      { status: res.errorCode === "RATE_LIMITED" ? 429 : 503 }
    );
  }

  await cacheSet(cacheKey, res.data, 60, 120);
  return NextResponse.json(
    buildEnvelope({
      ok: true,
      chain,
      data: res.data,
      source: [res.source],
      fetchedAt: res.fetchedAt,
      status: "fresh",
      coverage: 1,
    }),
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
  );
}
