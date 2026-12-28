export type ChainId = "solana" | "solana-devnet";

export type CheckStatus =
  | "verified"
  | "warning"
  | "high_risk"
  | "unknown"
  | "unavailable"
  | "not_applicable";

export type RiskLevel =
  | "lower_risk"
  | "moderate"
  | "elevated"
  | "high"
  | "insufficient_data";

export type EnvelopeStatus = "fresh" | "cached" | "stale" | "partial" | "unavailable";

export type ApiErrorCode =
  | "INVALID_INPUT"
  | "INVALID_ADDRESS"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "BUDGET_EXHAUSTED"
  | "PROVIDER_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  provider?: string;
}

export interface ApiMeta {
  source: string[];
  fetchedAt: string;
  status: EnvelopeStatus;
  cached: boolean;
  stale: boolean;
  coverage: number; // 0..1
  warnings: string[];
  disclaimer: string;
}

export interface ApiEnvelope<T> {
  ok: boolean;
  chain: ChainId;
  data: T | null;
  meta: ApiMeta;
  errors: ApiError[];
}

export interface Token2022ExtensionSummary {
  hasTransferFee: boolean;
  transferFeeBps: number | null;
  hasPermanentDelegate: boolean;
  permanentDelegateAddress: string | null;
  hasTransferHook: boolean;
  transferHookProgramId: string | null;
  defaultAccountState: string | null;
  rawExtensionTypes: string[];
}

export interface TokenCoreInfo {
  chain: ChainId;
  address: string;
  foundOnChain: boolean;
  isMintAccount: boolean;
  program: "spl-token" | "token-2022" | "unknown";
  decimals: number | null;
  totalSupplyRaw: string | null;
  totalSupplyFormatted: string | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  mintAuthorityState: "revoked" | "active" | "unknown";
  freezeAuthorityState: "revoked" | "active" | "unknown";
  token2022: Token2022ExtensionSummary | null;
  links: {
    solscan: string;
    dexscreener: string | null;
    rugcheck: string | null;
  };
}

export interface TokenMarketInfo {
  dexId: string | null;
  pairAddress: string | null;
  baseTokenAddress?: string | null;
  pairUrl: string | null;
  symbol: string | null;
  name: string | null;
  logoUrl: string | null;
  priceUsd: number | null;
  marketCap: number | null;
  fdv: number | null;
  /** True only when real marketCap was absent and fdv was used as fallback for ratio */
  ratioUsesFdv: boolean;
  liquidityUsd: number | null;
  liquidityToMcapPct: number | null;
  volume24hUsd: number | null;
  priceChange5m: number | null;
  priceChange1h: number | null;
  priceChange6h: number | null;
  priceChange24h: number | null;
  buys24h: number | null;
  sells24h: number | null;
  pairAgeHours: number | null;
  source: string;
  fetchedAt: string;
}

export interface SecurityCheckItem {
  id: string;
  category:
    | "authorities"
    | "contract_extensions"
    | "holder_concentration"
    | "liquidity"
    | "market_age"
    | "activity_reliability";
  status: CheckStatus;
  points: number | null; // null when unavailable / excluded from coverage
  maxPoints: number;
  value: string | null;
  explanationKey: string;
  limitationKey: string;
  source: string;
  checkedAt: string;
  evidenceUrl: string | null;
}

export interface RiskFactorBreakdown {
  category: SecurityCheckItem["category"];
  earnedPoints: number;
  availableMaxPoints: number;
  totalMaxPoints: number;
  coverage: number;
  status: CheckStatus;
}

export interface RiskAssessment {
  methodologyVersion: string;
  score: number | null; // null when dataCoverage < 0.60
  riskLevel: RiskLevel;
  dataCoverage: number; // 0..1
  dataConfidence: number; // 0..1
  hardCapsApplied: string[];
  factors: RiskFactorBreakdown[];
  assessedAt: string;
}

export interface TokenAnalysisResult {
  core: TokenCoreInfo;
  market: TokenMarketInfo | null;
  checks: SecurityCheckItem[];
  risk: RiskAssessment;
  providerStatuses: {
    rpc: string;
    market: string;
  };
  warnings: string[];
}

export interface SearchTokenHit {
  chain: ChainId;
  address: string;
  pairAddress: string | null;
  symbol: string | null;
  name: string | null;
  dexId: string | null;
  priceUsd: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  pairUrl: string | null;
  source: string;
}

export interface NormalizedResult<T> {
  data: T | null;
  chain: ChainId;
  source: string;
  fetchedAt: string;
  stale: boolean;
  cached: boolean;
  coverage: number;
  warnings: string[];
  errorCode?: ApiErrorCode;
}
