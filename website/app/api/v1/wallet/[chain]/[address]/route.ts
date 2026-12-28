import { NextRequest, NextResponse } from "next/server";
import { fetchWalletOverview } from "@/lib/radar/onchain-intel";
import { buildEnvelope } from "@/lib/radar/token-service";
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
        errors: [{ code: "INVALID_ADDRESS", message: "Invalid chain or Solana wallet address." }],
      }),
      { status: 400 }
    );
  }

  const envelope = await fetchWalletOverview(chain, address);
  return NextResponse.json(envelope, {
    status: envelope.ok ? 200 : 503,
    headers: {
      "Cache-Control": envelope.ok
        ? "public, s-maxage=120, stale-while-revalidate=300"
        : "no-store",
    },
  });
}
