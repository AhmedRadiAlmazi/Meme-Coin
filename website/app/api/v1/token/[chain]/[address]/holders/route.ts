import { NextRequest, NextResponse } from "next/server";
import { fetchTopHolders } from "@/lib/radar/onchain-intel";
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

  // Pull total supply from cached token analysis when available so percentages are accurate
  const tokenRes = await analyzeToken(chain, address);
  const envelope = await fetchTopHolders(
    chain,
    address,
    tokenRes.data?.core.totalSupplyRaw,
    tokenRes.data?.core.decimals
  );

  return NextResponse.json(envelope, {
    status: envelope.ok ? 200 : 503,
    headers: {
      "Cache-Control": envelope.ok
        ? "public, s-maxage=300, stale-while-revalidate=900"
        : "no-store",
    },
  });
}
