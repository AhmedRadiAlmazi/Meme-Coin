import type { ChainId } from "./types";

const SOLANA_BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export const ALLOWED_CHAINS: ReadonlySet<string> = new Set(["solana", "solana-devnet"]);

const ALLOWED_EXTERNAL_HOSTS = new Set([
  "solscan.io",
  "explorer.solana.com",
  "dexscreener.com",
  "www.dexscreener.com",
  "geckoterminal.com",
  "www.geckoterminal.com",
  "rugcheck.xyz",
]);

const ALLOWED_IMAGE_HOSTS = new Set([
  "dd.dexscreener.com",
  "cdn.dexscreener.com",
  "assets.coingecko.com",
  "coin-images.coingecko.com",
  "raw.githubusercontent.com",
  "arweave.net",
  "ipfs.io",
  "cloudflare-ipfs.com",
]);

export function parseChainId(raw: string | null | undefined): ChainId | null {
  if (!raw) return null;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === "mainnet-beta") return "solana";
  if (cleaned === "devnet") return "solana-devnet";
  if (ALLOWED_CHAINS.has(cleaned)) return cleaned as ChainId;
  return null;
}

export function isValidSolanaAddress(address: string | null | undefined): boolean {
  if (typeof address !== "string") return false;
  return SOLANA_BASE58_RE.test(address.trim());
}

export function sanitizeExternalUrl(
  raw: string | null | undefined,
  opts?: { allowAnyHttpsHost?: boolean }
): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    if (opts?.allowAnyHttpsHost) return parsed.toString();
    if (!ALLOWED_EXTERNAL_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeImageUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.toLowerCase();
    if (ALLOWED_IMAGE_HOSTS.has(host)) return parsed.toString();
    return null;
  } catch {
    return null;
  }
}

export function sanitizeSearchQuery(raw: string | null | undefined): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 64);
}
