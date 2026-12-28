import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  isValidSolanaAddress,
  parseChainId,
  sanitizeExternalUrl,
  sanitizeImageUrl,
  sanitizeSearchQuery,
} from "../lib/radar/validators";
import { budgetManager } from "../lib/radar/budget";
import { parseToken2022Extensions } from "../lib/radar/solana-rpc";
import { evaluateTokenRisk } from "../lib/radar/risk-engine";
import { detectTokenAnomalies } from "../lib/radar/anomalies";
import { evaluateAlertRule } from "../lib/radar/alerts";
import type { TokenCoreInfo, TokenMarketInfo } from "../lib/radar/types";

const SAMPLE_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

function makeCore(overrides: Partial<TokenCoreInfo> = {}): TokenCoreInfo {
  return {
    chain: "solana",
    address: SAMPLE_MINT,
    foundOnChain: true,
    isMintAccount: true,
    program: "spl-token",
    decimals: 6,
    totalSupplyRaw: "1000000000000",
    totalSupplyFormatted: "1,000,000",
    mintAuthority: null,
    freezeAuthority: null,
    mintAuthorityState: "revoked",
    freezeAuthorityState: "revoked",
    token2022: null,
    links: {
      solscan: `https://solscan.io/token/${SAMPLE_MINT}`,
      dexscreener: `https://dexscreener.com/solana/${SAMPLE_MINT}`,
      rugcheck: `https://rugcheck.xyz/tokens/${SAMPLE_MINT}`,
    },
    ...overrides,
  };
}

function makeMarket(overrides: Partial<TokenMarketInfo> = {}): TokenMarketInfo {
  return {
    dexId: "raydium",
    pairAddress: "PairAddr11111111111111111111111111111111111",
    pairUrl: "https://dexscreener.com/solana/pair",
    symbol: "TEST",
    name: "Test Token",
    logoUrl: null,
    priceUsd: 1.0,
    marketCap: 1_000_000,
    fdv: 1_000_000,
    ratioUsesFdv: false,
    liquidityUsd: 200_000,
    liquidityToMcapPct: 20,
    volume24hUsd: 50_000,
    priceChange5m: 0.1,
    priceChange1h: 0.5,
    priceChange6h: 1.2,
    priceChange24h: 2.0,
    buys24h: 100,
    sells24h: 80,
    pairAgeHours: 1000,
    source: "dexscreener",
    fetchedAt: "2026-12-28T00:00:00.000Z",
    ...overrides,
  };
}

describe("validators", () => {
  it("validates Solana base58 addresses", () => {
    assert.equal(isValidSolanaAddress(SAMPLE_MINT), true);
    assert.equal(isValidSolanaAddress("abc"), false);
    assert.equal(isValidSolanaAddress("0OIl" + "1".repeat(40)), false);
  });

  it("normalizes supported chain IDs and rejects unknown chains", () => {
    assert.equal(parseChainId("solana"), "solana");
    assert.equal(parseChainId("mainnet-beta"), "solana");
    assert.equal(parseChainId("devnet"), "solana-devnet");
    assert.equal(parseChainId("ethereum"), null);
  });

  it("sanitizes external and image URLs strictly", () => {
    assert.equal(sanitizeExternalUrl("https://solscan.io/token/abc"), "https://solscan.io/token/abc");
    assert.equal(sanitizeExternalUrl("http://solscan.io/token/abc"), null);
    assert.equal(sanitizeExternalUrl("javascript:alert(1)"), null);
    assert.equal(sanitizeExternalUrl("https://evil.example.com"), null);
    assert.equal(sanitizeImageUrl("https://dd.dexscreener.com/img.png"), "https://dd.dexscreener.com/img.png");
    assert.equal(sanitizeImageUrl("https://evil.example.com/x.png"), null);
  });

  it("strips control chars from search queries", () => {
    assert.equal(sanitizeSearchQuery("  sol\u0000ana  "), "solana");
  });
});

describe("budgetManager", () => {
  beforeEach(() => budgetManager.reset());

  it("opens circuit breaker after 3 consecutive errors", () => {
    assert.equal(budgetManager.canCall("helius-rpc").allowed, true);
    budgetManager.recordError("helius-rpc");
    budgetManager.recordError("helius-rpc");
    assert.equal(budgetManager.canCall("helius-rpc").allowed, true);
    budgetManager.recordError("helius-rpc");
    assert.deepEqual(budgetManager.canCall("helius-rpc"), {
      allowed: false,
      reason: "circuit_open",
    });
  });

  it("coalesces concurrent identical calls", async () => {
    let calls = 0;
    const fn = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 20));
      return "ok";
    };
    const results = await Promise.all(
      Array.from({ length: 10 }, () => budgetManager.coalesce("same-key", fn))
    );
    assert.equal(calls, 1);
    assert.equal(results.every((r) => r === "ok"), true);
  });
});

describe("parseToken2022Extensions", () => {
  it("extracts transfer fee, permanent delegate, transfer hook, and default state", () => {
    const summary = parseToken2022Extensions([
      { extension: "transferFeeConfig", state: { newerTransferFee: { transferFeeBasisPoints: 250 } } },
      { extension: "permanentDelegate", state: { delegate: "Delegate111" } },
      { extension: "transferHook", state: { programId: "Hook111" } },
      { extension: "defaultAccountState", state: { state: "frozen" } },
    ]);
    assert.equal(summary.hasTransferFee, true);
    assert.equal(summary.transferFeeBps, 250);
    assert.equal(summary.hasPermanentDelegate, true);
    assert.equal(summary.permanentDelegateAddress, "Delegate111");
    assert.equal(summary.hasTransferHook, true);
    assert.equal(summary.defaultAccountState, "frozen");
  });
});

describe("Risk Engine v1.0.0", () => {
  it("returns insufficient_data when market data is missing (coverage < 0.60)", () => {
    const { risk } = evaluateTokenRisk({
      core: makeCore(),
      market: null,
      rpcSource: "solana-public-rpc",
      stale: false,
    });
    assert.equal(risk.score, null);
    assert.equal(risk.riskLevel, "insufficient_data");
    assert.ok(risk.dataCoverage < 0.6);
  });

  it("applies hard cap when mintAuthority is active", () => {
    const { risk } = evaluateTokenRisk({
      core: makeCore({ mintAuthority: "Auth111", mintAuthorityState: "active" }),
      market: makeMarket(),
      rpcSource: "helius-rpc",
      stale: false,
    });
    assert.ok(risk.score !== null && risk.score <= 59);
    assert.ok(risk.hardCapsApplied.includes("active_mint_authority"));
  });

  it("applies hard cap for Token-2022 permanent delegate and default frozen state", () => {
    const { risk } = evaluateTokenRisk({
      core: makeCore({
        program: "token-2022",
        token2022: {
          hasTransferFee: false,
          transferFeeBps: null,
          hasPermanentDelegate: true,
          permanentDelegateAddress: "Del111",
          hasTransferHook: false,
          transferHookProgramId: null,
          defaultAccountState: "frozen",
          rawExtensionTypes: ["permanentDelegate", "defaultAccountState"],
        },
      }),
      market: makeMarket(),
      rpcSource: "helius-rpc",
      stale: false,
    });
    assert.ok(risk.score !== null && risk.score <= 34);
    assert.equal(risk.riskLevel, "high");
    assert.ok(risk.hardCapsApplied.includes("token_2022_permanent_delegate"));
    assert.ok(risk.hardCapsApplied.includes("token_2022_default_frozen"));
  });

  it("scores clean SPL token with healthy market data as lower_risk", () => {
    const { risk } = evaluateTokenRisk({
      core: makeCore(),
      market: makeMarket(),
      rpcSource: "helius-rpc",
      stale: false,
    });
    assert.ok(risk.score !== null && risk.score >= 80);
    assert.equal(risk.riskLevel, "lower_risk");
    assert.equal(risk.hardCapsApplied.length, 0);
  });

  it("reduces dataConfidence when ratio falls back to FDV or data is stale", () => {
    const fresh = evaluateTokenRisk({
      core: makeCore(),
      market: makeMarket(),
      rpcSource: "helius-rpc",
      stale: false,
    });
    const staleFdv = evaluateTokenRisk({
      core: makeCore(),
      market: makeMarket({ marketCap: null, ratioUsesFdv: true }),
      rpcSource: "helius-rpc",
      stale: true,
    });
    assert.ok(staleFdv.risk.dataConfidence < fresh.risk.dataConfidence);
  });
});

describe("detectTokenAnomalies", () => {
  it("flags sharp price moves, thin liquidity, elevated vol/liq, and sell skew neutrally", () => {
    const anomalies = detectTokenAnomalies(
      makeMarket({
        priceChange24h: -55,
        liquidityUsd: 2_000,
        volume24hUsd: 40_000,
        buys24h: 10,
        sells24h: 50,
      })
    );
    const ids = anomalies.map((a) => a.id);
    assert.ok(ids.includes("sharp_price_move"));
    assert.ok(ids.includes("elevated_vol_liq_ratio"));
    assert.ok(ids.includes("thin_liquidity"));
    assert.ok(ids.includes("heavy_sell_skew"));
  });

  it("returns empty array for null market data", () => {
    assert.deepEqual(detectTokenAnomalies(null), []);
  });
});

describe("evaluateAlertRule", () => {
  const baseRule = {
    id: "1",
    chain: "solana" as const,
    address: SAMPLE_MINT,
    condition: "price_below" as const,
    threshold: 1.0,
    enabled: true,
    triggered: false,
    lastCheckedAt: null,
    lastObservedValue: null,
    createdAt: "2026-12-28T00:00:00.000Z",
  };

  it("triggers price_below and liquidity_below accurately", () => {
    assert.equal(evaluateAlertRule(baseRule, 0.95, 50_000).triggered, true);
    assert.equal(evaluateAlertRule(baseRule, 1.05, 50_000).triggered, false);
    assert.equal(
      evaluateAlertRule({ ...baseRule, condition: "liquidity_below", threshold: 10_000 }, 1.0, 5_000).triggered,
      true
    );
    assert.equal(
      evaluateAlertRule({ ...baseRule, enabled: false }, 0.5, 1_000).triggered,
      false
    );
  });
});

describe("regression tests — production hardening", () => {
  beforeEach(() => budgetManager.reset());

  it("isolates Devnet circuit breakers from Mainnet providers", () => {
    budgetManager.recordError("alchemy-rpc", "solana-devnet");
    budgetManager.recordError("alchemy-rpc", "solana-devnet");
    budgetManager.recordError("alchemy-rpc", "solana-devnet");
    assert.deepEqual(budgetManager.canCall("alchemy-rpc", "solana-devnet"), {
      allowed: false,
      reason: "circuit_open",
    });
    assert.deepEqual(budgetManager.canCall("alchemy-rpc", "solana"), {
      allowed: true,
    });
  });

  it("enforces per-client sliding-window rate limits", () => {
    const r1 = budgetManager.checkClientRateLimit("c_test", "api", 2, 60_000);
    const r2 = budgetManager.checkClientRateLimit("c_test", "api", 2, 60_000);
    const r3 = budgetManager.checkClientRateLimit("c_test", "api", 2, 60_000);
    assert.equal(r1.allowed, true);
    assert.equal(r2.allowed, true);
    assert.equal(r3.allowed, false);
    assert.ok(r3.retryAfterSeconds >= 1);
  });

  it("never reports 100% coverage while holder_concentration & metadata_mutability are unimplemented", () => {
    const { risk } = evaluateTokenRisk({
      core: makeCore(),
      market: makeMarket(),
      rpcSource: "alchemy-rpc",
      stale: false,
    });
    assert.ok(risk.dataCoverage <= 0.8, `Expected coverage <= 0.8, got ${risk.dataCoverage}`);
    assert.ok(risk.score !== null);
  });

  it("applies freeze authority hard cap (<= 74) and thin liquidity penalty", () => {
    const { risk } = evaluateTokenRisk({
      core: makeCore({ freezeAuthority: "Freeze111", freezeAuthorityState: "active" }),
      market: makeMarket({ liquidityUsd: 500, liquidityToMcapPct: 0.5 }),
      rpcSource: "alchemy-rpc",
      stale: false,
    });
    assert.ok(risk.score !== null && risk.score <= 74);
    assert.ok(risk.hardCapsApplied.includes("active_freeze_authority"));
  });

  it("returns null score (never 0) when market data is missing on Devnet or Mainnet", () => {
    const { risk } = evaluateTokenRisk({
      core: makeCore({ chain: "solana-devnet" }),
      market: null,
      rpcSource: "solana-devnet-public-rpc",
      stale: false,
    });
    assert.equal(risk.score, null);
    assert.equal(risk.riskLevel, "insufficient_data");
    assert.ok(risk.dataCoverage < 0.6);
  });

  it("enforces shared global provider budget across Mainnet and Devnet", () => {
    budgetManager.recordAttempt("alchemy-rpc", 4_000, "solana-devnet");
    assert.deepEqual(budgetManager.canCall("alchemy-rpc", "solana-devnet"), {
      allowed: false,
      reason: "budget_exhausted",
    });
    assert.deepEqual(budgetManager.canCall("alchemy-rpc", "solana"), {
      allowed: true,
    });
    budgetManager.recordAttempt("alchemy-rpc", 36_000, "solana");
    assert.deepEqual(budgetManager.canCall("alchemy-rpc", "solana"), {
      allowed: false,
      reason: "global_budget_exhausted",
    });
  });

  it("documents wSOL-style clean SPL score=100 while coverage stays strictly < 100%", () => {
    const { risk } = evaluateTokenRisk({
      core: makeCore({
        address: "So11111111111111111111111111111111111111112",
        decimals: 9,
        totalSupplyRaw: "0",
        totalSupplyFormatted: "0",
      }),
      market: makeMarket({ marketCap: null, ratioUsesFdv: true }),
      rpcSource: "alchemy-rpc",
      stale: false,
    });
    assert.ok(risk.dataCoverage < 1);
    assert.ok(risk.dataConfidence < risk.dataCoverage);
  });
});

describe("RC2 human-readable formatters", () => {
  it("formats compact USD, small ratios (<0.01%), pair age, and hard cap labels cleanly", async () => {
    const {
      formatCompactUsd,
      formatRatioPct,
      formatPairAge,
      formatHardCapLabel,
      formatCheckStatusLabel,
    } = await import("../lib/radar/format");

    assert.equal(formatCompactUsd(1_834_249.02), "$1.83M");
    assert.equal(formatCompactUsd(69_425_725_324), "$69.43B");
    assert.equal(formatRatioPct(0.0026), "<0.01%");
    assert.equal(formatRatioPct(0), "0%");
    assert.equal(formatPairAge(20767.9, "en"), "~2y 4mo");
    assert.equal(formatPairAge(20767.9, "ar"), "سنتان و4 أشهر تقريباً");
    assert.ok(formatHardCapLabel("active_mint_authority", "ar").includes("نشطة"));
    assert.equal(formatCheckStatusLabel("high_risk", "mint_authority", "active", "ar"), "نشطة");
    assert.equal(formatCheckStatusLabel("verified", "mint_authority", "revoked", "en"), "Revoked");
  });
});
