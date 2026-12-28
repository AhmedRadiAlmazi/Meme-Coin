import { NextRequest, NextResponse } from "next/server";
import { analyzeToken, buildEnvelope } from "@/lib/radar/token-service";
import { isValidSolanaAddress, parseChainId } from "@/lib/radar/validators";
import type { ApiEnvelope, TokenAnalysisResult } from "@/lib/radar/types";

export async function GET(req: NextRequest) {
  const chain = parseChainId(req.nextUrl.searchParams.get("chain") ?? "solana");
  const raw = req.nextUrl.searchParams.get("addresses") ?? "";

  if (!chain) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain: "solana",
        data: null,
        source: [],
        status: "unavailable",
        errors: [{ code: "INVALID_INPUT", message: "Unsupported blockchain network." }],
      }),
      { status: 400 }
    );
  }

  const unique = Array.from(
    new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );

  if (unique.length < 2 || unique.length > 5) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain,
        data: null,
        source: [],
        status: "unavailable",
        errors: [
          {
            code: "INVALID_INPUT",
            message: "Provide between 2 and 5 unique token addresses to compare.",
          },
        ],
      }),
      { status: 400 }
    );
  }

  const invalid = unique.find((a) => !isValidSolanaAddress(a));
  if (invalid) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain,
        data: null,
        source: [],
        status: "unavailable",
        errors: [{ code: "INVALID_ADDRESS", message: "One or more addresses are invalid." }],
      }),
      { status: 400 }
    );
  }

  const results: ApiEnvelope<TokenAnalysisResult>[] = await Promise.all(
    unique.map((addr) => analyzeToken(chain, addr))
  );

  const sources = Array.from(new Set(results.flatMap((r) => r.meta.source)));
  const items = results.map((r, i) => ({
    address: unique[i],
    ok: r.ok,
    status: r.meta.status,
    fetchedAt: r.meta.fetchedAt,
    cached: r.meta.cached,
    stale: r.meta.stale,
    data: r.data,
  }));

  return NextResponse.json(
    buildEnvelope({
      ok: true,
      chain,
      data: items,
      source: sources,
      status: results.every((r) => r.ok) ? "fresh" : "partial",
      coverage: results.filter((r) => r.ok).length / results.length,
      warnings: [
        "Comparison is informational only. Values may reflect slightly different fetch timestamps.",
      ],
    }),
    {
      headers: {
        "Cache-Control": "public, s-maxage=45, stale-while-revalidate=120",
      },
    }
  );
}
