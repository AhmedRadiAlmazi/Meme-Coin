import { NextRequest, NextResponse } from "next/server";
import { analyzeToken, buildEnvelope } from "@/lib/radar/token-service";
import { isValidSolanaAddress, parseChainId } from "@/lib/radar/validators";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ chain: string; address: string }> }
) {
  const { chain: rawChain, address: rawAddress } = await context.params;
  const chain = parseChainId(rawChain);
  const address = rawAddress?.trim() || "";

  if (!chain || !isValidSolanaAddress(address)) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain: chain ?? "solana",
        data: null,
        source: [],
        status: "unavailable",
        errors: [{ code: "INVALID_ADDRESS", message: "Invalid chain or Solana address." }],
      }),
      { status: 400 }
    );
  }

  const res = await analyzeToken(chain, address);
  if (!res.ok || !res.data) {
    return NextResponse.json(res, { status: 503 });
  }

  return NextResponse.json(
    buildEnvelope({
      ok: true,
      chain,
      data: {
        program: res.data.core.program,
        mintAuthorityState: res.data.core.mintAuthorityState,
        freezeAuthorityState: res.data.core.freezeAuthorityState,
        token2022: res.data.core.token2022,
        checks: res.data.checks,
      },
      source: res.meta.source,
      fetchedAt: res.meta.fetchedAt,
      status: res.meta.status,
      cached: res.meta.cached,
      stale: res.meta.stale,
      coverage: res.data.risk.dataCoverage,
      warnings: res.meta.warnings,
    }),
    { headers: { "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300" } }
  );
}
