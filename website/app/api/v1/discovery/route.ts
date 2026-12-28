import { NextRequest, NextResponse } from "next/server";
import {
  fetchDiscoveryTokens,
  type DiscoveryFilter,
} from "@/lib/radar/discovery";
import { buildEnvelope } from "@/lib/radar/token-service";
import { parseChainId } from "@/lib/radar/validators";

const ALLOWED_FILTERS: ReadonlySet<string> = new Set([
  "trending",
  "new_pairs",
  "high_volume",
]);

export async function GET(req: NextRequest) {
  const chain = parseChainId(req.nextUrl.searchParams.get("chain") ?? "solana");
  const rawFilter = req.nextUrl.searchParams.get("filter") ?? "trending";
  const rawLimit = Number(req.nextUrl.searchParams.get("limit") ?? "20");

  if (!chain || chain === "solana-devnet") {
    return NextResponse.json(
      buildEnvelope({
        ok: false,
        chain: "solana",
        data: null,
        source: [],
        status: "unavailable",
        errors: [
          {
            code: "INVALID_INPUT",
            message: "Discovery is currently supported on Solana Mainnet only.",
          },
        ],
      }),
      { status: 400 }
    );
  }

  const filter: DiscoveryFilter = ALLOWED_FILTERS.has(rawFilter)
    ? (rawFilter as DiscoveryFilter)
    : "trending";
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(50, Math.floor(rawLimit))) : 20;

  const envelope = await fetchDiscoveryTokens(filter, limit);
  return NextResponse.json(envelope, {
    status: envelope.ok ? 200 : 503,
    headers: {
      "Cache-Control": envelope.ok
        ? "public, s-maxage=120, stale-while-revalidate=300"
        : "no-store",
    },
  });
}
