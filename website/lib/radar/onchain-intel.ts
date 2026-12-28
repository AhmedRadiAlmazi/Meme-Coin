import { budgetManager, fetchWithTimeout } from "./budget";
import { cacheGet, cacheSet } from "./cache";
import { getRuntimeSecret } from "./env";
import type { ApiEnvelope, ChainId } from "./types";
import { buildEnvelope } from "./token-service";

export interface HolderEntry {
  rank: number;
  tokenAccount: string;
  amountUi: number;
  pctOfSupply: number | null;
  explorerUrl: string;
}

export interface HolderSnapshot {
  accountScope: "top_token_accounts";
  top1Pct: number | null;
  top10Pct: number | null;
  top20Pct: number | null;
  entries: HolderEntry[];
  source: string;
  note: string;
}

export interface WalletTokenBalance {
  mint: string;
  tokenAccount: string;
  amountUi: number;
  decimals: number;
  explorerUrl: string;
}

export interface WalletSignatureItem {
  signature: string;
  slot: number;
  blockTime: number | null;
  err: boolean;
  explorerUrl: string;
}

export interface WalletOverview {
  chain: ChainId;
  address: string;
  solBalance: number;
  tokenBalances: WalletTokenBalance[];
  recentTransactions: WalletSignatureItem[];
  source: string;
  limitations: string[];
}

async function getRpcList(chain: ChainId): Promise<Array<{ id: string; url: string }>> {
  const isDevnet = chain === "solana-devnet";
  const list: Array<{ id: string; url: string }> = [];

  const heliusKey = await getRuntimeSecret("HELIUS_API_KEY");
  if (heliusKey) {
    list.push({
      id: "helius-rpc",
      url: isDevnet
        ? `https://devnet.helius-rpc.com/?api-key=${encodeURIComponent(heliusKey)}`
        : `https://mainnet.helius-rpc.com/?api-key=${encodeURIComponent(heliusKey)}`,
    });
  }

  const alchemyKey = await getRuntimeSecret("ALCHEMY_API_KEY");
  if (alchemyKey) {
    list.push({
      id: "alchemy-rpc",
      url: isDevnet
        ? `https://solana-devnet.g.alchemy.com/v2/${encodeURIComponent(alchemyKey)}`
        : `https://solana-mainnet.g.alchemy.com/v2/${encodeURIComponent(alchemyKey)}`,
    });
  }

  if (isDevnet) {
    list.push({ id: "solana-devnet-public-rpc", url: "https://api.devnet.solana.com" });
  } else {
    list.push({ id: "solana-mainnet-publicnode", url: "https://solana-rpc.publicnode.com" });
    list.push({ id: "solana-mainnet-public-rpc", url: "https://api.mainnet.solana.com" });
  }

  return list;
}

async function rpcCall<T>(
  chain: ChainId,
  method: string,
  params: unknown[]
): Promise<{ result: T | null; source: string; warnings: string[] }> {
  const warnings: string[] = [];
  for (const ep of await getRpcList(chain)) {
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
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      });
      if (!res.ok) {
        // Method-level 403 on public RPCs should not trip the circuit breaker for basic reads
        if (res.status !== 403) {
          budgetManager.recordError(ep.id, chain);
        }
        warnings.push(`${ep.id} returned HTTP ${res.status}.`);
        continue;
      }
      const json = (await res.json()) as { result?: T; error?: unknown };
      if (json.error) {
        budgetManager.recordError(ep.id, chain);
        warnings.push(`${ep.id} returned RPC error.`);
        continue;
      }
      budgetManager.recordSuccess(ep.id, chain);
      return { result: json.result ?? null, source: ep.id, warnings };
    } catch {
      budgetManager.recordError(ep.id, chain);
      warnings.push(`${ep.id} unreachable.`);
    }
  }
  return { result: null, source: "none", warnings };
}

export async function fetchTopHolders(
  chain: ChainId,
  mintAddress: string,
  totalSupplyRaw?: string | null,
  decimals?: number | null
): Promise<ApiEnvelope<HolderSnapshot>> {
  const cacheKey = `v1:holders:${chain}:${mintAddress}`;
  const cached = await cacheGet<HolderSnapshot>(cacheKey);
  if (cached && !cached.stale) {
    return buildEnvelope({
      ok: true,
      chain,
      data: cached.value,
      source: [cached.value.source],
      status: "cached",
      cached: true,
      coverage: 1,
    });
  }

  return budgetManager.coalesce(cacheKey, async () => {
    const res = await rpcCall<{
      value?: Array<{
        address: string;
        amount: string;
        decimals: number;
        uiAmount?: number | null;
      }>;
    }>(chain, "getTokenLargestAccounts", [mintAddress]);

    if (!res.result?.value) {
      return buildEnvelope<HolderSnapshot>({
        ok: false,
        chain,
        data: null,
        source: res.source === "none" ? [] : [res.source],
        status: "unavailable",
        coverage: 0,
        warnings: res.warnings,
        errors: [
          {
            code: "PROVIDER_UNAVAILABLE",
            message: "Top holder accounts are temporarily unavailable.",
          },
        ],
      });
    }

    let supplyUi: number | null = null;
    if (totalSupplyRaw && typeof decimals === "number") {
      try {
        const whole = Number(BigInt(totalSupplyRaw)) / 10 ** decimals;
        if (Number.isFinite(whole) && whole > 0) supplyUi = whole;
      } catch {
        supplyUi = null;
      }
    }

    const suffix = chain === "solana-devnet" ? "?cluster=devnet" : "";
    const entries: HolderEntry[] = res.result.value.slice(0, 20).map((item, idx) => {
      const amountUi =
        typeof item.uiAmount === "number"
          ? item.uiAmount
          : Number(item.amount) / 10 ** (item.decimals || 0);
      const pctOfSupply =
        supplyUi && supplyUi > 0 ? Number(((amountUi / supplyUi) * 100).toFixed(2)) : null;
      return {
        rank: idx + 1,
        tokenAccount: item.address,
        amountUi,
        pctOfSupply,
        explorerUrl: `https://solscan.io/account/${encodeURIComponent(item.address)}${suffix}`,
      };
    });

    const sumPct = (slice: HolderEntry[]) => {
      if (slice.length === 0 || slice.some((e) => e.pctOfSupply === null)) return null;
      return Number(slice.reduce((acc, e) => acc + (e.pctOfSupply ?? 0), 0).toFixed(2));
    };

    const snapshot: HolderSnapshot = {
      accountScope: "top_token_accounts",
      top1Pct: sumPct(entries.slice(0, 1)),
      top10Pct: sumPct(entries.slice(0, 10)),
      top20Pct: sumPct(entries.slice(0, 20)),
      entries,
      source: res.source,
      note: "These are top SPL token accounts (not necessarily unique wallet owners). Liquidity pools, burn addresses, and program-owned accounts are not auto-excluded without verified labels.",
    };

    await cacheSet(cacheKey, snapshot, 300, 900);
    return buildEnvelope({
      ok: true,
      chain,
      data: snapshot,
      source: [res.source],
      status: "fresh",
      coverage: 1,
      warnings: res.warnings,
    });
  });
}

export async function fetchWalletOverview(
  chain: ChainId,
  address: string
): Promise<ApiEnvelope<WalletOverview>> {
  const cacheKey = `v1:wallet:${chain}:${address}`;
  const cached = await cacheGet<WalletOverview>(cacheKey);
  if (cached && !cached.stale) {
    return buildEnvelope({
      ok: true,
      chain,
      data: cached.value,
      source: [cached.value.source],
      status: "cached",
      cached: true,
      coverage: 1,
    });
  }

  return budgetManager.coalesce(cacheKey, async () => {
    const [balRes, tokRes, sigRes] = await Promise.all([
      rpcCall<{ value?: number }>(chain, "getBalance", [address]),
      rpcCall<{
        value?: Array<{
          pubkey: string;
          account?: {
            data?: {
              parsed?: {
                info?: {
                  mint?: string;
                  tokenAmount?: { uiAmount?: number | null; decimals?: number };
                };
              };
            };
          };
        }>;
      }>(chain, "getTokenAccountsByOwner", [
        address,
        { programId: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
        { encoding: "jsonParsed" },
      ]),
      rpcCall<
        Array<{ signature: string; slot: number; blockTime?: number | null; err?: unknown }>
      >(chain, "getSignaturesForAddress", [address, { limit: 15 }]),
    ]);

    if (balRes.result === null && tokRes.result === null && sigRes.result === null) {
      return buildEnvelope<WalletOverview>({
        ok: false,
        chain,
        data: null,
        source: [],
        status: "unavailable",
        coverage: 0,
        warnings: [...balRes.warnings, ...tokRes.warnings, ...sigRes.warnings],
        errors: [
          { code: "PROVIDER_UNAVAILABLE", message: "Wallet RPC providers are temporarily unavailable." },
        ],
      });
    }

    const suffix = chain === "solana-devnet" ? "?cluster=devnet" : "";
    const tokenBalances: WalletTokenBalance[] = (tokRes.result?.value ?? [])
      .map((t) => {
        const info = t.account?.data?.parsed?.info;
        const mint = info?.mint ?? "";
        const amountUi = info?.tokenAmount?.uiAmount ?? 0;
        const decimals = info?.tokenAmount?.decimals ?? 0;
        return {
          mint,
          tokenAccount: t.pubkey,
          amountUi,
          decimals,
          explorerUrl: `https://solscan.io/token/${encodeURIComponent(mint)}${suffix}`,
        };
      })
      .filter((b) => b.mint && b.amountUi > 0)
      .slice(0, 50);

    const recentTransactions: WalletSignatureItem[] = (sigRes.result ?? []).map((s) => ({
      signature: s.signature,
      slot: s.slot,
      blockTime: s.blockTime ?? null,
      err: s.err !== null && s.err !== undefined,
      explorerUrl: `https://solscan.io/tx/${encodeURIComponent(s.signature)}${suffix}`,
    }));

    const overview: WalletOverview = {
      chain,
      address,
      solBalance: (balRes.result?.value ?? 0) / 1_000_000_000,
      tokenBalances,
      recentTransactions,
      source: balRes.source !== "none" ? balRes.source : tokRes.source,
      limitations: [
        "Historical PnL is intentionally omitted because accurate cost-basis tracking requires paid indexing.",
        "Only SPL Token Program balances are listed (Token-2022 balances may require additional queries).",
        "Off-chain activity, unpriced assets, and fees are excluded.",
      ],
    };

    await cacheSet(cacheKey, overview, 120, 300);
    return buildEnvelope({
      ok: true,
      chain,
      data: overview,
      source: [overview.source],
      status: "fresh",
      coverage: 0.7,
    });
  });
}
