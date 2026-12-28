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

  if (!isValidSolanaAddress(address)) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain,
        data: null,
        source: [],
        status: "unavailable",
        errors: [{ code: "INVALID_ADDRESS", message: "Invalid Solana address format." }],
      }),
      { status: 400 }
    );
  }

  const envelope = await analyzeToken(chain, address);
  return NextResponse.json(envelope, {
    status: envelope.ok ? 200 : 503,
    headers: {
      "Cache-Control": envelope.ok
        ? "public, s-maxage=45, stale-while-revalidate=120"
        : "no-store",
    },
  });
}
