import { NextRequest, NextResponse } from "next/server";
import { cacheGet, cacheSet } from "@/lib/radar/cache";
import { searchSolanaTokens } from "@/lib/radar/market-providers";
import { buildEnvelope } from "@/lib/radar/token-service";
import type { SearchTokenHit } from "@/lib/radar/types";
import {
  isValidSolanaAddress,
  parseChainId,
  sanitizeSearchQuery,
} from "@/lib/radar/validators";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ chain: string; address: string }> }
) {
  const { chain: rawChain, address: rawAddress } = await context.params;
  const chain = parseChainId(rawChain);
  const address = rawAddress?.trim() || "";
  const query = sanitizeSearchQuery(req.nextUrl.searchParams.get("q"));

  if (!chain || chain === "solana-devnet" || !isValidSolanaAddress(address)) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain: chain ?? "solana",
        data: null,
        source: [],
        status: "unavailable",
        errors: [
          {
            code: "INVALID_ADDRESS",
            message: "Similar-token check requires a valid Solana Mainnet address.",
          },
        ],
      }),
      { status: 400 }
    );
  }

  if (query.length < 2) {
    return NextResponse.json(
      buildEnvelope({
        ok: true,
        chain,
        data: [] as SearchTokenHit[],
        source: ["none"],
        status: "fresh",
        coverage: 0,
      })
    );
  }

  const cacheKey = `v1:similar:${chain}:${query.toLowerCase()}:${address}`;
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
      { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } }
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
            message: "Similar-token check is temporarily unavailable.",
          },
        ],
      }),
      { status: res.errorCode === "RATE_LIMITED" ? 429 : 503 }
    );
  }

  const normalizedQuery = query.toLowerCase();
  const others = res.data
    .filter((hit) => hit.address !== address)
    .filter((hit) => {
      const sym = hit.symbol?.toLowerCase() ?? "";
      const name = hit.name?.toLowerCase() ?? "";
      return sym === normalizedQuery || sym.includes(normalizedQuery) || name.includes(normalizedQuery);
    })
    .sort((a, b) => (b.liquidityUsd ?? 0) - (a.liquidityUsd ?? 0))
    .slice(0, 6);

  await cacheSet(cacheKey, others, 120, 300);

  return NextResponse.json(
    buildEnvelope({
      ok: true,
      chain,
      data: others,
      source: [res.source],
      fetchedAt: res.fetchedAt,
      status: "fresh",
      coverage: 1,
      warnings:
        others.length > 0
          ? ["Multiple tokens share a similar symbol or name. Verify the official Mint address independently."]
          : [],
    }),
    { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" } }
  );
}
