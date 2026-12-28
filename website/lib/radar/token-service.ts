import { budgetManager } from "./budget";
import { cacheGet, cacheSet } from "./cache";
import { fetchTokenMarket } from "./market-providers";
import { evaluateTokenRisk } from "./risk-engine";
import { fetchSolanaTokenCore } from "./solana-rpc";
import type {
  ApiEnvelope,
  ApiError,
  ChainId,
  EnvelopeStatus,
  TokenAnalysisResult,
} from "./types";

const STANDARD_DISCLAIMER =
  "Informational analysis only. Not financial advice. Missing data does not mean a token is safe.";

const CACHE_TTL_SEC = 45;
const STALE_TTL_SEC = 300;

export function buildEnvelope<T>(params: {
  ok: boolean;
  chain: ChainId;
  data: T | null;
  source: string[];
  fetchedAt?: string;
  status: EnvelopeStatus;
  cached?: boolean;
  stale?: boolean;
  coverage?: number;
  warnings?: string[];
  errors?: ApiError[];
}): ApiEnvelope<T> {
  return {
    ok: params.ok,
    chain: params.chain,
    data: params.data,
    meta: {
      source: params.source,
      fetchedAt: params.fetchedAt ?? new Date().toISOString(),
      status: params.status,
      cached: params.cached ?? false,
      stale: params.stale ?? false,
      coverage: params.coverage ?? (params.data ? 1 : 0),
      warnings: params.warnings ?? [],
      disclaimer: STANDARD_DISCLAIMER,
    },
    errors: params.errors ?? [],
  };
}

export async function analyzeToken(
  chain: ChainId,
  address: string
): Promise<ApiEnvelope<TokenAnalysisResult>> {
  const cacheKey = `v1:token:${chain}:${address}`;
  const cached = await cacheGet<TokenAnalysisResult>(cacheKey);

  if (cached && !cached.stale) {
    return buildEnvelope({
      ok: true,
      chain,
      data: cached.value,
      source: [cached.value.providerStatuses.rpc, cached.value.providerStatuses.market].filter(
        (s) => s !== "none"
      ),
      fetchedAt: cached.value.risk.assessedAt,
      status: "cached",
      cached: true,
      stale: false,
      coverage: cached.value.risk.dataCoverage,
      warnings: cached.value.warnings,
    });
  }

  return budgetManager.coalesce(cacheKey, async () => {
    const [coreRes, marketRes] = await Promise.all([
      fetchSolanaTokenCore(chain, address),
      fetchTokenMarket(chain, address),
    ]);

    const warnings = [...coreRes.warnings, ...marketRes.warnings];
    const sources = [coreRes.source, marketRes.source].filter((s) => s !== "none");

    if (!coreRes.data) {
      if (cached) {
        return buildEnvelope({
          ok: true,
          chain,
          data: cached.value,
          source: [cached.value.providerStatuses.rpc, cached.value.providerStatuses.market].filter(
            (s) => s !== "none"
          ),
          fetchedAt: cached.value.risk.assessedAt,
          status: "stale",
          cached: true,
          stale: true,
          coverage: cached.value.risk.dataCoverage,
          warnings: [...cached.value.warnings, "Serving stale cached data due to upstream failure."],
        });
      }

      // Graceful partial degradation: if market data succeeded, return partial analysis
      if (marketRes.data) {
        const isDevnet = chain === "solana-devnet";
        const fallbackCore: TokenAnalysisResult["core"] = {
          chain,
          address,
          foundOnChain: false,
          isMintAccount: false,
          program: "unknown",
          decimals: null,
          totalSupplyRaw: null,
          totalSupplyFormatted: null,
          mintAuthority: null,
          freezeAuthority: null,
          mintAuthorityState: "unknown",
          freezeAuthorityState: "unknown",
          token2022: null,
          links: {
            solscan: `https://solscan.io/token/${encodeURIComponent(address)}${isDevnet ? "?cluster=devnet" : ""}`,
            dexscreener: isDevnet
              ? null
              : `https://dexscreener.com/solana/${encodeURIComponent(address)}`,
            rugcheck: isDevnet
              ? null
              : `https://rugcheck.xyz/tokens/${encodeURIComponent(address)}`,
          },
        };
        const { checks, risk } = evaluateTokenRisk({
          core: fallbackCore,
          market: marketRes.data,
          rpcSource: "none",
          stale: false,
        });
        return buildEnvelope<TokenAnalysisResult>({
          ok: true,
          chain,
          data: {
            core: fallbackCore,
            market: marketRes.data,
            checks,
            risk,
            providerStatuses: { rpc: "none", market: marketRes.source },
            warnings,
          },
          source: sources,
          fetchedAt: risk.assessedAt,
          status: "partial",
          coverage: risk.dataCoverage,
          warnings,
        });
      }

      return buildEnvelope<TokenAnalysisResult>({
        ok: false,
        chain,
        data: null,
        source: sources,
        status: "unavailable",
        coverage: 0,
        warnings,
        errors: [
          {
            code: coreRes.errorCode ?? "PROVIDER_UNAVAILABLE",
            message: "Unable to reach blockchain RPC providers.",
          },
        ],
      });
    }

    // If user pasted a DEX Pair Address instead of a Mint Address, re-fetch on-chain core info
    // for the resolved base token mint so Security Checks & Risk Score work automatically!
    let resolvedCore = coreRes.data;
    if (
      !resolvedCore.isMintAccount &&
      marketRes.data?.baseTokenAddress &&
      marketRes.data.baseTokenAddress !== address
    ) {
      const baseCoreRes = await fetchSolanaTokenCore(chain, marketRes.data.baseTokenAddress);
      if (baseCoreRes.data?.isMintAccount) {
        resolvedCore = baseCoreRes.data;
        warnings.push(...baseCoreRes.warnings);
      }
    }

    const { checks, risk } = evaluateTokenRisk({
      core: resolvedCore,
      market: marketRes.data,
      rpcSource: coreRes.source,
      stale: false,
    });

    const result: TokenAnalysisResult = {
      core: resolvedCore,
      market: marketRes.data,
      checks,
      risk,
      providerStatuses: {
        rpc: coreRes.source,
        market: marketRes.source,
      },
      warnings,
    };

    await cacheSet(cacheKey, result, CACHE_TTL_SEC, STALE_TTL_SEC);

    const status: EnvelopeStatus =
      marketRes.errorCode && chain === "solana" ? "partial" : "fresh";

    return buildEnvelope({
      ok: true,
      chain,
      data: result,
      source: sources,
      fetchedAt: risk.assessedAt,
      status,
      cached: false,
      stale: false,
      coverage: risk.dataCoverage,
      warnings,
    });
  });
}
