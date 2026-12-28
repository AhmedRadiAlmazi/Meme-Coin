import { NextRequest, NextResponse } from "next/server";
import {
  fetchGeckoTopPoolForMint,
  fetchTokenOhlcv,
  isSupportedTimeframe,
} from "@/lib/radar/discovery";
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

  let envelope = poolAddress ? await fetchTokenOhlcv(poolAddress, tf) : null;

  // Fallback: DexScreener's primary pool address may not be indexed on GeckoTerminal
  // (e.g. USDC). Query GeckoTerminal's own top pool for the mint and retry OHLCV.
  if (!envelope || !envelope.ok || !envelope.data || envelope.data.candles.length === 0) {
    const geckoPool = await fetchGeckoTopPoolForMint(address);
    if (geckoPool && geckoPool !== poolAddress) {
      envelope = await fetchTokenOhlcv(geckoPool, tf);
    }
  }

  if (!envelope || !envelope.ok || !envelope.data) {
    return NextResponse.json(
      envelope ??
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
              message: "No trading pool with historical candles was found on GeckoTerminal.",
            },
          ],
        }),
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(envelope, {
    status: 200,
    headers: {
      "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300",
    },
  });
}
