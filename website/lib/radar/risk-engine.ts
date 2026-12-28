import type {
  RiskAssessment,
  RiskFactorBreakdown,
  RiskLevel,
  SecurityCheckItem,
  TokenCoreInfo,
  TokenMarketInfo,
} from "./types";

export const RISK_METHODOLOGY_VERSION = "1.0.0";
export const MIN_COVERAGE_FOR_SCORE = 0.6;

/**
 * Evaluates a token strictly per FALQO_RISK_SCORING_METHODOLOGY.md (v1.0.0).
 * Never labels any token "safe" unconditionally.
 * Separates Risk Score, Data Coverage, and Data Confidence.
 */
export function evaluateTokenRisk(params: {
  core: TokenCoreInfo;
  market: TokenMarketInfo | null;
  rpcSource: string;
  stale: boolean;
  checkedAt?: string;
}): { checks: SecurityCheckItem[]; risk: RiskAssessment } {
  const { core, market, rpcSource, stale } = params;
  const checkedAt = params.checkedAt ?? new Date().toISOString();
  const checks: SecurityCheckItem[] = [];
  const hardCapsApplied: string[] = [];
  let maxAllowedScore = 100;

  // --- Category 1: Authorities (30 max) ---
  if (core.isMintAccount) {
    checks.push({
      id: "mint_authority",
      category: "authorities",
      status: core.mintAuthorityState === "revoked" ? "verified" : "high_risk",
      points: core.mintAuthorityState === "revoked" ? 15 : 0,
      maxPoints: 15,
      value: core.mintAuthorityState,
      explanationKey: "check_mint_authority",
      limitationKey: "lim_onchain_snapshot",
      source: rpcSource,
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
    if (core.mintAuthorityState === "active") {
      maxAllowedScore = Math.min(maxAllowedScore, 59);
      hardCapsApplied.push("active_mint_authority");
    }

    checks.push({
      id: "freeze_authority",
      category: "authorities",
      status: core.freezeAuthorityState === "revoked" ? "verified" : "high_risk",
      points: core.freezeAuthorityState === "revoked" ? 10 : 0,
      maxPoints: 10,
      value: core.freezeAuthorityState,
      explanationKey: "check_freeze_authority",
      limitationKey: "lim_onchain_snapshot",
      source: rpcSource,
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
    if (core.freezeAuthorityState === "active") {
      maxAllowedScore = Math.min(maxAllowedScore, 74);
      hardCapsApplied.push("active_freeze_authority");
    }
  } else {
    checks.push({
      id: "mint_authority",
      category: "authorities",
      status: "unavailable",
      points: null,
      maxPoints: 15,
      value: null,
      explanationKey: "check_mint_authority",
      limitationKey: "lim_not_mint_account",
      source: rpcSource,
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
    checks.push({
      id: "freeze_authority",
      category: "authorities",
      status: "unavailable",
      points: null,
      maxPoints: 10,
      value: null,
      explanationKey: "check_freeze_authority",
      limitationKey: "lim_not_mint_account",
      source: rpcSource,
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
  }

  // Metadata Update Authority (requires Metaplex PDA lookup / DAS — Phase 1.5 / 3)
  checks.push({
    id: "metadata_mutability",
    category: "authorities",
    status: "unavailable",
    points: null,
    maxPoints: 5,
    value: null,
    explanationKey: "check_metadata_mutability",
    limitationKey: "lim_metadata_pda_pending",
    source: "none",
    checkedAt,
    evidenceUrl: core.links.solscan,
  });

  // --- Category 2: Contract Extensions / Token-2022 (15 max) ---
  if (core.isMintAccount && core.program === "spl-token") {
    checks.push({
      id: "token_2022_extensions",
      category: "contract_extensions",
      status: "not_applicable",
      points: 15,
      maxPoints: 15,
      value: "spl-token",
      explanationKey: "check_token_2022",
      limitationKey: "lim_spl_standard",
      source: rpcSource,
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
  } else if (core.isMintAccount && core.program === "token-2022" && core.token2022) {
    const ext = core.token2022;
    const feePoints =
      !ext.hasTransferFee
        ? 3
        : ext.transferFeeBps !== null && ext.transferFeeBps <= 100
          ? 2
          : 0;
    const delegatePoints = ext.hasPermanentDelegate ? 0 : 6;
    const hookPoints = ext.hasTransferHook ? 0 : 4;
    const defaultFrozen = ext.defaultAccountState?.toLowerCase() === "frozen";
    const statePoints = defaultFrozen ? 0 : 2;

    if (ext.hasPermanentDelegate) {
      maxAllowedScore = Math.min(maxAllowedScore, 55);
      hardCapsApplied.push("token_2022_permanent_delegate");
    }
    if (defaultFrozen) {
      maxAllowedScore = Math.min(maxAllowedScore, 34);
      hardCapsApplied.push("token_2022_default_frozen");
    }

    checks.push({
      id: "token_2022_permanent_delegate",
      category: "contract_extensions",
      status: ext.hasPermanentDelegate ? "high_risk" : "verified",
      points: delegatePoints,
      maxPoints: 6,
      value: ext.hasPermanentDelegate ? ext.permanentDelegateAddress ?? "enabled" : "none",
      explanationKey: "check_permanent_delegate",
      limitationKey: "lim_onchain_snapshot",
      source: rpcSource,
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
    checks.push({
      id: "token_2022_transfer_hook",
      category: "contract_extensions",
      status: ext.hasTransferHook ? "warning" : "verified",
      points: hookPoints,
      maxPoints: 4,
      value: ext.hasTransferHook ? ext.transferHookProgramId ?? "enabled" : "none",
      explanationKey: "check_transfer_hook",
      limitationKey: "lim_hook_behavior_external",
      source: rpcSource,
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
    checks.push({
      id: "token_2022_transfer_fee",
      category: "contract_extensions",
      status: !ext.hasTransferFee
        ? "verified"
        : ext.transferFeeBps !== null && ext.transferFeeBps <= 100
          ? "warning"
          : "high_risk",
      points: feePoints,
      maxPoints: 3,
      value:
        ext.hasTransferFee && ext.transferFeeBps !== null
          ? `${(ext.transferFeeBps / 100).toFixed(2)}%`
          : ext.hasTransferFee
            ? "enabled"
            : "none",
      explanationKey: "check_transfer_fee",
      limitationKey: "lim_onchain_snapshot",
      source: rpcSource,
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
    checks.push({
      id: "token_2022_default_state",
      category: "contract_extensions",
      status: defaultFrozen ? "high_risk" : "verified",
      points: statePoints,
      maxPoints: 2,
      value: ext.defaultAccountState ?? "initialized",
      explanationKey: "check_default_state",
      limitationKey: "lim_onchain_snapshot",
      source: rpcSource,
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
  } else {
    checks.push({
      id: "token_2022_extensions",
      category: "contract_extensions",
      status: "unavailable",
      points: null,
      maxPoints: 15,
      value: null,
      explanationKey: "check_token_2022",
      limitationKey: "lim_not_mint_account",
      source: "none",
      checkedAt,
      evidenceUrl: core.links.solscan,
    });
  }

  // --- Category 3: Holder Concentration (15 max — Phase 3) ---
  checks.push({
    id: "holder_concentration",
    category: "holder_concentration",
    status: "unavailable",
    points: null,
    maxPoints: 15,
    value: null,
    explanationKey: "check_holder_concentration",
    limitationKey: "lim_holders_phase3",
    source: "none",
    checkedAt,
    evidenceUrl: core.links.solscan,
  });

  // --- Category 4: Liquidity (20 max) ---
  if (market && market.liquidityUsd !== null) {
    const ratio = market.liquidityToMcapPct;
    const ratioPts =
      ratio === null ? null : ratio >= 10 ? 12 : ratio >= 5 ? 8 : ratio >= 2 ? 4 : 0;
    const depth = market.liquidityUsd;
    const depthPts = depth >= 50_000 ? 8 : depth >= 10_000 ? 5 : depth >= 1_000 ? 2 : 0;

    checks.push({
      id: "liquidity_ratio",
      category: "liquidity",
      status:
        ratioPts === null
          ? "unknown"
          : ratioPts >= 8
            ? "verified"
            : ratioPts >= 4
              ? "warning"
              : "high_risk",
      points: ratioPts,
      maxPoints: 12,
      value:
        ratio !== null
          ? `${ratio}%${market.ratioUsesFdv ? " (FDV)" : ""}`
          : null,
      explanationKey: "check_liquidity_ratio",
      limitationKey: market.ratioUsesFdv ? "lim_ratio_uses_fdv" : "lim_market_snapshot",
      source: market.source,
      checkedAt: market.fetchedAt,
      evidenceUrl: market.pairUrl,
    });

    checks.push({
      id: "liquidity_depth",
      category: "liquidity",
      status: depthPts >= 5 ? "verified" : depthPts >= 2 ? "warning" : "high_risk",
      points: depthPts,
      maxPoints: 8,
      value: `$${depth.toLocaleString("en-US", { maximumFractionDigits: 0 })}`,
      explanationKey: "check_liquidity_depth",
      limitationKey: "lim_market_snapshot",
      source: market.source,
      checkedAt: market.fetchedAt,
      evidenceUrl: market.pairUrl,
    });
  } else {
    checks.push({
      id: "liquidity_ratio",
      category: "liquidity",
      status: "unavailable",
      points: null,
      maxPoints: 12,
      value: null,
      explanationKey: "check_liquidity_ratio",
      limitationKey: "lim_no_market_data",
      source: "none",
      checkedAt,
      evidenceUrl: core.links.dexscreener,
    });
    checks.push({
      id: "liquidity_depth",
      category: "liquidity",
      status: "unavailable",
      points: null,
      maxPoints: 8,
      value: null,
      explanationKey: "check_liquidity_depth",
      limitationKey: "lim_no_market_data",
      source: "none",
      checkedAt,
      evidenceUrl: core.links.dexscreener,
    });
  }

  // --- Category 5: Market Age (10 max) ---
  if (market && market.pairAgeHours !== null) {
    const h = market.pairAgeHours;
    const agePts = h >= 720 ? 10 : h >= 168 ? 7 : h >= 24 ? 4 : 1;
    checks.push({
      id: "pair_age",
      category: "market_age",
      status: agePts >= 7 ? "verified" : agePts >= 4 ? "warning" : "high_risk",
      points: agePts,
      maxPoints: 10,
      value: h >= 48 ? `${Math.floor(h / 24)}d` : `${h}h`,
      explanationKey: "check_pair_age",
      limitationKey: "lim_pair_age_primary",
      source: market.source,
      checkedAt: market.fetchedAt,
      evidenceUrl: market.pairUrl,
    });
  } else {
    checks.push({
      id: "pair_age",
      category: "market_age",
      status: "unavailable",
      points: null,
      maxPoints: 10,
      value: null,
      explanationKey: "check_pair_age",
      limitationKey: "lim_no_market_data",
      source: "none",
      checkedAt,
      evidenceUrl: core.links.dexscreener,
    });
  }

  // --- Category 6: Activity & Reliability (10 max) ---
  if (market && market.buys24h !== null && market.sells24h !== null) {
    const total = market.buys24h + market.sells24h;
    const sellShare = total > 0 ? market.sells24h / total : 0;
    const actPts =
      total >= 20 && sellShare >= 0.15 && sellShare <= 0.65
        ? 6
        : total > 0
          ? 3
          : 0;
    checks.push({
      id: "tx_balance",
      category: "activity_reliability",
      status: actPts === 6 ? "verified" : actPts === 3 ? "warning" : "unknown",
      points: actPts,
      maxPoints: 6,
      value: `${market.buys24h}B / ${market.sells24h}S`,
      explanationKey: "check_tx_balance",
      limitationKey: "lim_activity_not_proof",
      source: market.source,
      checkedAt: market.fetchedAt,
      evidenceUrl: market.pairUrl,
    });
  } else {
    checks.push({
      id: "tx_balance",
      category: "activity_reliability",
      status: "unavailable",
      points: null,
      maxPoints: 6,
      value: null,
      explanationKey: "check_tx_balance",
      limitationKey: "lim_no_market_data",
      source: "none",
      checkedAt,
      evidenceUrl: core.links.dexscreener,
    });
  }

  const reliabilityPts = stale ? 1 : core.isMintAccount && market ? 4 : core.isMintAccount ? 2 : 0;
  checks.push({
    id: "data_freshness",
    category: "activity_reliability",
    status: stale ? "warning" : reliabilityPts >= 4 ? "verified" : "unknown",
    points: reliabilityPts,
    maxPoints: 4,
    value: stale ? "stale" : "fresh",
    explanationKey: "check_data_freshness",
    limitationKey: "lim_external_providers",
    source: "internal",
    checkedAt,
    evidenceUrl: null,
  });

  // --- Aggregate Factors ---
  const categories: RiskFactorBreakdown["category"][] = [
    "authorities",
    "contract_extensions",
    "holder_concentration",
    "liquidity",
    "market_age",
    "activity_reliability",
  ];

  const factors: RiskFactorBreakdown[] = categories.map((cat) => {
    const items = checks.filter((c) => c.category === cat);
    const totalMaxPoints = items.reduce((s, i) => s + i.maxPoints, 0);
    const availableItems = items.filter((i) => i.points !== null);
    const availableMaxPoints = availableItems.reduce((s, i) => s + i.maxPoints, 0);
    const earnedPoints = availableItems.reduce((s, i) => s + (i.points ?? 0), 0);
    const coverage = totalMaxPoints > 0 ? availableMaxPoints / totalMaxPoints : 0;

    let status: RiskFactorBreakdown["status"] = "unavailable";
    if (availableItems.length > 0) {
      if (items.some((i) => i.status === "high_risk")) status = "high_risk";
      else if (items.some((i) => i.status === "warning")) status = "warning";
      else if (items.every((i) => i.status === "not_applicable")) status = "not_applicable";
      else status = "verified";
    }

    return {
      category: cat,
      earnedPoints,
      availableMaxPoints,
      totalMaxPoints,
      coverage: Number(coverage.toFixed(2)),
      status,
    };
  });

  const totalEarned = factors.reduce((s, f) => s + f.earnedPoints, 0);
  const totalAvailable = factors.reduce((s, f) => s + f.availableMaxPoints, 0);
  const totalPossible = factors.reduce((s, f) => s + f.totalMaxPoints, 0);
  const dataCoverage = totalPossible > 0 ? Number((totalAvailable / totalPossible).toFixed(2)) : 0;

  let dataConfidence = dataCoverage;
  if (stale) dataConfidence *= 0.7;
  if (market?.ratioUsesFdv) dataConfidence *= 0.9;
  dataConfidence = Number(Math.max(0, Math.min(1, dataConfidence)).toFixed(2));

  let score: number | null = null;
  let riskLevel: RiskLevel = "insufficient_data";

  if (dataCoverage >= MIN_COVERAGE_FOR_SCORE && totalAvailable > 0) {
    const normalized = Math.round((totalEarned / totalAvailable) * 100);
    score = Math.min(normalized, maxAllowedScore);
    riskLevel =
      score >= 80
        ? "lower_risk"
        : score >= 60
          ? "moderate"
          : score >= 35
            ? "elevated"
            : "high";
  }

  return {
    checks,
    risk: {
      methodologyVersion: RISK_METHODOLOGY_VERSION,
      score,
      riskLevel,
      dataCoverage,
      dataConfidence,
      hardCapsApplied,
      factors,
      assessedAt: checkedAt,
    },
  };
}
