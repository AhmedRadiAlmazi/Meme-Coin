import { budgetManager, fetchWithTimeout } from "./budget";
import { getRuntimeSecret } from "./env";
import type {
  ChainId,
  NormalizedResult,
  Token2022ExtensionSummary,
  TokenCoreInfo,
} from "./types";

const SPL_TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

interface RpcEndpoint {
  id: string;
  url: string;
}

interface ParsedExtension {
  extension?: string;
  state?: {
    newerTransferFee?: { transferFeeBasisPoints?: number };
    olderTransferFee?: { transferFeeBasisPoints?: number };
    delegate?: string | null;
    programId?: string | null;
    state?: string;
  };
}

export function parseToken2022Extensions(
  extensions: unknown
): Token2022ExtensionSummary {
  const list = Array.isArray(extensions) ? (extensions as ParsedExtension[]) : [];
  const rawExtensionTypes: string[] = [];
  let hasTransferFee = false;
  let transferFeeBps: number | null = null;
  let hasPermanentDelegate = false;
  let permanentDelegateAddress: string | null = null;
  let hasTransferHook = false;
  let transferHookProgramId: string | null = null;
  let defaultAccountState: string | null = null;

  for (const ext of list) {
    if (!ext || typeof ext.extension !== "string") continue;
    rawExtensionTypes.push(ext.extension);

    if (ext.extension === "transferFeeConfig") {
      hasTransferFee = true;
      const bps =
        ext.state?.newerTransferFee?.transferFeeBasisPoints ??
        ext.state?.olderTransferFee?.transferFeeBasisPoints;
      if (typeof bps === "number") transferFeeBps = bps;
    }

    if (ext.extension === "permanentDelegate") {
      const delegate = ext.state?.delegate;
      if (typeof delegate === "string" && delegate.length > 0) {
        hasPermanentDelegate = true;
        permanentDelegateAddress = delegate;
      }
    }

    if (ext.extension === "transferHook") {
      const prog = ext.state?.programId;
      if (typeof prog === "string" && prog.length > 0) {
        hasTransferHook = true;
        transferHookProgramId = prog;
      }
    }

    if (ext.extension === "defaultAccountState" && typeof ext.state?.state === "string") {
      defaultAccountState = ext.state.state;
    }
  }

  return {
    hasTransferFee,
    transferFeeBps,
    hasPermanentDelegate,
    permanentDelegateAddress,
    hasTransferHook,
    transferHookProgramId,
    defaultAccountState,
    rawExtensionTypes,
  };
}

async function getSolanaEndpoints(chain: ChainId): Promise<RpcEndpoint[]> {
  const isDevnet = chain === "solana-devnet";
  const endpoints: RpcEndpoint[] = [];

  const heliusKey = await getRuntimeSecret("HELIUS_API_KEY");
  if (heliusKey) {
    endpoints.push({
      id: "helius-rpc",
      url: isDevnet
        ? `https://devnet.helius-rpc.com/?api-key=${encodeURIComponent(heliusKey)}`
        : `https://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(heliusKey)}`,
    });
  }

  const alchemyKey = await getRuntimeSecret("ALCHEMY_API_KEY");
  if (alchemyKey) {
    endpoints.push({
      id: "alchemy-rpc",
      url: isDevnet
        ? `https://solana-devnet.g.alchemy.com/v2/${encodeURIComponent(alchemyKey)}`
        : `https://solana-mainnet.g.alchemy.com/v2/${encodeURIComponent(alchemyKey)}`,
    });
  }

  const customUrl = isDevnet
    ? (await getRuntimeSecret("SOLANA_DEVNET_RPC_URL")) || (await getRuntimeSecret("SOLANA_RPC_URL"))
    : (await getRuntimeSecret("SOLANA_MAINNET_RPC_URL")) || (await getRuntimeSecret("SOLANA_RPC_URL"));

  if (customUrl && /^https:\/\//.test(customUrl)) {
    endpoints.push({
      id: isDevnet ? "solana-devnet-public-rpc" : "solana-mainnet-public-rpc",
      url: customUrl,
    });
  }

  if (isDevnet) {
    endpoints.push({
      id: "solana-devnet-public-rpc",
      url: "https://api.devnet.solana.com",
    });
  } else {
    endpoints.push({
      id: "solana-mainnet-publicnode",
      url: "https://solana-rpc.publicnode.com",
    });
    endpoints.push({
      id: "solana-mainnet-public-rpc",
      url: "https://api.mainnet.solana.com",
    });
    endpoints.push({
      id: "solana-mainnet-public-rpc",
      url: "https://api.mainnet-beta.solana.com",
    });
  }

  // Deduplicate by URL
  const seen = new Set<string>();
  return endpoints.filter((ep) => {
    if (seen.has(ep.url)) return false;
    seen.add(ep.url);
    return true;
  });
}

function formatWholeSupply(rawSupply: string, decimals: number): string {
  try {
    const whole = BigInt(rawSupply) / 10n ** BigInt(decimals);
    return whole.toLocaleString("en-US");
  } catch {
    return rawSupply;
  }
}

export async function fetchSolanaTokenCore(
  chain: ChainId,
  address: string
): Promise<NormalizedResult<TokenCoreInfo>> {
  const endpoints = await getSolanaEndpoints(chain);
  const warnings: string[] = [];
  const fetchedAt = new Date().toISOString();

  for (const ep of endpoints) {
    const gate = budgetManager.canCall(ep.id, chain);
    if (!gate.allowed) {
      warnings.push(`${ep.id} skipped (${gate.reason}).`);
      continue;
    }

    budgetManager.recordAttempt(ep.id, 1, chain);
    try {
      const res = await fetchWithTimeout(ep.url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getAccountInfo",
          params: [address, { encoding: "jsonParsed" }],
        }),
      });

      if (!res.ok) {
        budgetManager.recordError(ep.id, chain);
        warnings.push(`${ep.id} returned HTTP ${res.status}.`);
        continue;
      }

      const json = (await res.json()) as {
        error?: { code?: number; message?: string };
        result?: {
          value?: {
            owner?: string;
            data?: {
              parsed?: {
                type?: string;
                info?: {
                  mintAuthority?: string | null;
                  freezeAuthority?: string | null;
                  supply?: string;
                  decimals?: number;
                  extensions?: unknown;
                };
              };
            };
          } | null;
        };
      };

      if (json.error) {
        budgetManager.recordError(ep.id, chain);
        warnings.push(`${ep.id} returned RPC error.`);
        continue;
      }

      budgetManager.recordSuccess(ep.id, chain);
      const value = json.result?.value;
      const isDevnet = chain === "solana-devnet";
      const solscanSuffix = isDevnet ? "?cluster=devnet" : "";

      const baseLinks = {
        solscan: `https://solscan.io/token/${encodeURIComponent(address)}${solscanSuffix}`,
        dexscreener: isDevnet
          ? null
          : `https://dexscreener.com/solana/${encodeURIComponent(address)}`,
        rugcheck: isDevnet
          ? null
          : `https://rugcheck.xyz/tokens/${encodeURIComponent(address)}`,
      };

      if (!value) {
        return {
          data: {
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
            links: baseLinks,
          },
          chain,
          source: ep.id,
          fetchedAt,
          stale: false,
          cached: false,
          coverage: 0,
          warnings,
        };
      }

      const program: TokenCoreInfo["program"] =
        value.owner === SPL_TOKEN_PROGRAM
          ? "spl-token"
          : value.owner === TOKEN_2022_PROGRAM
            ? "token-2022"
            : "unknown";

      const parsed = value.data?.parsed;
      const info = parsed?.info;
      const isMint =
        parsed?.type === "mint" &&
        info !== undefined &&
        typeof info.decimals === "number" &&
        typeof info.supply === "string";

      const token2022 =
        isMint && program === "token-2022"
          ? parseToken2022Extensions(info?.extensions)
          : null;

      return {
        data: {
          chain,
          address,
          foundOnChain: true,
          isMintAccount: isMint,
          program,
          decimals: isMint ? info.decimals! : null,
          totalSupplyRaw: isMint ? info.supply! : null,
          totalSupplyFormatted: isMint ? formatWholeSupply(info.supply!, info.decimals!) : null,
          mintAuthority: isMint ? info.mintAuthority ?? null : null,
          freezeAuthority: isMint ? info.freezeAuthority ?? null : null,
          mintAuthorityState: isMint
            ? info.mintAuthority === null
              ? "revoked"
              : "active"
            : "unknown",
          freezeAuthorityState: isMint
            ? info.freezeAuthority === null
              ? "revoked"
              : "active"
            : "unknown",
          token2022,
          links: baseLinks,
        },
        chain,
        source: ep.id,
        fetchedAt,
        stale: false,
        cached: false,
        coverage: isMint ? 1 : 0.2,
        warnings,
      };
    } catch {
      budgetManager.recordError(ep.id, chain);
      warnings.push(`${ep.id} unreachable or timed out.`);
    }
  }

  return {
    data: null,
    chain,
    source: "none",
    fetchedAt,
    stale: false,
    cached: false,
    coverage: 0,
    warnings,
    errorCode: "PROVIDER_UNAVAILABLE",
  };
}
