import { NextRequest, NextResponse } from "next/server";
import { fetchTokenOhlcv, isSupportedTimeframe } from "@/lib/radar/discovery";
import { analyzeToken, buildEnvelope } from "@/lib/radar/token-service";
import { isValidSolanaAddress, parseChainId } from "@/lib/radar/validators";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ chain: string; address: string }> }
) {
  const { chain: rawChain, address: rawAddress } = await context.params;
  const chain = parseChainId(rawChain);
  const address = rawAddress?.trim() || "";
  const tf = req.nextUrl.searchParams.get("tf") ?? "1h";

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
            message: "Charts require a valid Solana Mainnet token address.",
          },
        ],
      }),
      { status: 400 }
    );
  }

  if (!isSupportedTimeframe(tf)) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain,
        data: null,
        source: [],
        status: "unavailable",
        errors: [{ code: "INVALID_INPUT", message: "Unsupported timeframe." }],
      }),
      { status: 400 }
    );
  }

  // Allow optional explicit pool query param to avoid redundant lookup
  let poolAddress = req.nextUrl.searchParams.get("pool")?.trim() || "";
  if (poolAddress && !isValidSolanaAddress(poolAddress)) {
    poolAddress = "";
  }

  if (!poolAddress) {
    const tokenRes = await analyzeToken(chain, address);
    poolAddress = tokenRes.data?.market?.pairAddress ?? "";
  }

  if (!poolAddress) {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain,
        data: null,
        source: [],
        status: "unavailable",
        coverage: 0,
        errors: [
          {
            code: "NOT_FOUND",
            message: "No primary trading pool was found for historical candles.",
          },
        ],
      }),
      { status: 404 }
    );
  }

  const envelope = await fetchTokenOhlcv(poolAddress, tf);
  return NextResponse.json(envelope, {
    status: envelope.ok ? 200 : 503,
    headers: {
      "Cache-Control": envelope.ok
        ? "public, s-maxage=180, stale-while-revalidate=300"
        : "no-store",
    },
  });
}
