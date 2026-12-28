import { NextRequest, NextResponse } from "next/server";
import { analyzeToken } from "@/lib/radar/token-service";
import { isValidSolanaAddress } from "@/lib/radar/validators";

export type AuthorityState = "revoked" | "active" | "unknown";
export type LegacyRiskLevel =
  | "lower_risk"
  | "moderate"
  | "elevated"
  | "high"
  | "insufficient_data";

export interface InspectPayload {
  mint: string;
  cluster: "mainnet-beta" | "devnet";
  foundOnChain: boolean;
  isMintAccount: boolean;
  program: "spl-token" | "token-2022" | "unknown";
  decimals: number | null;
  totalSupply: string | null;
  security: {
    mintAuthority: AuthorityState;
    freezeAuthority: AuthorityState;
  };
  market: {
    dexId: string | null;
    pairUrl: string | null;
    symbol: string | null;
    name: string | null;
    priceUsd: number | null;
    marketCap: number | null;
    fdv: number | null;
    liquidityUsd: number | null;
    liquidityToMcapPct: number | null;
    volume24hUsd: number | null;
    buys24h: number | null;
    sells24h: number | null;
    pairAgeHours: number | null;
  } | null;
  /** Nullable: NEVER coerced to 0 when dataCoverage < 0.60 */
  score: number | null;
  riskLevel: LegacyRiskLevel;
  dataCoverage: number;
  dataConfidence: number;
  hardCapsApplied: string[];
  methodologyVersion: string;
  checks: Array<{
    id: string;
    status: "pass" | "warn" | "fail" | "info";
    points: number;
    maxPoints: number;
  }>;
  links: {
    solscan: string;
    dexscreener: string | null;
    rugcheck: string | null;
  };
  cached: boolean;
  stale: boolean;
  checkedAt: string;
  warnings: string[];
}

function mapLegacyStatus(status: string): "pass" | "warn" | "fail" | "info" {
  if (status === "verified" || status === "not_applicable") return "pass";
  if (status === "warning") return "warn";
  if (status === "high_risk") return "fail";
  return "info";
}

/**
 * Backward-compatible wrapper over `/api/v1/token/:chain/:address`
 * powered by the shared `analyzeToken` service.
 * Strictly preserves `score: null` and `riskLevel: "insufficient_data"` when coverage < 60%.
 */
export async function GET(req: NextRequest) {
  const mint = req.nextUrl.searchParams.get("mint")?.trim() || "";
  const rawCluster = req.nextUrl.searchParams.get("cluster")?.trim() || "mainnet-beta";
  const cluster: "mainnet-beta" | "devnet" =
    rawCluster === "devnet" ? "devnet" : "mainnet-beta";

  if (!isValidSolanaAddress(mint)) {
    return NextResponse.json(
      { error: "Invalid Solana mint address format." },
      { status: 400 }
    );
  }

  const chain = cluster === "devnet" ? "solana-devnet" : "solana";
  const envelope = await analyzeToken(chain, mint);

  if (!envelope.ok || !envelope.data) {
    return NextResponse.json(
      { error: "Inspection providers are temporarily unavailable." },
      { status: 503 }
    );
  }

  const { core, market, checks, risk, warnings } = envelope.data;
  const legacyChecks = checks
    .filter((c) => c.points !== null)
    .map((c) => ({
      id: c.id,
      status: mapLegacyStatus(c.status),
      points: c.points ?? 0,
      maxPoints: c.maxPoints,
    }));

  const payload: InspectPayload = {
    mint: core.address,
    cluster,
    foundOnChain: core.foundOnChain,
    isMintAccount: core.isMintAccount,
    program: core.program,
    decimals: core.decimals,
    totalSupply: core.totalSupplyFormatted,
    security: {
      mintAuthority: core.mintAuthorityState,
      freezeAuthority: core.freezeAuthorityState,
    },
    market: market
      ? {
          dexId: market.dexId,
          pairUrl: market.pairUrl,
          symbol: market.symbol,
          name: market.name,
          priceUsd: market.priceUsd,
          marketCap: market.marketCap,
          fdv: market.fdv,
          liquidityUsd: market.liquidityUsd,
          liquidityToMcapPct: market.liquidityToMcapPct,
          volume24hUsd: market.volume24hUsd,
          buys24h: market.buys24h,
          sells24h: market.sells24h,
          pairAgeHours: market.pairAgeHours,
        }
      : null,
    score: risk.score,
    riskLevel: risk.riskLevel,
    dataCoverage: risk.dataCoverage,
    dataConfidence: risk.dataConfidence,
    hardCapsApplied: risk.hardCapsApplied,
    methodologyVersion: risk.methodologyVersion,
    checks: legacyChecks,
    links: core.links,
    cached: envelope.meta.cached,
    stale: envelope.meta.stale,
    checkedAt: envelope.meta.fetchedAt,
    warnings,
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=45, stale-while-revalidate=300",
    },
  });
}
