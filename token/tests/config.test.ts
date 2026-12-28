import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertSufficientBalance,
  calculateAllocation,
  formatRawAmount,
  getCluster,
  getTokenConfig,
  isPlaceholderUri,
  parsePositiveWholeBigInt,
  parsePublicKey,
  solscanTokenUrl,
  solscanTxUrl,
  toRawAmount,
} from "../src/config.js";

describe("FALQO token config & security guards", () => {
  it("defaults to devnet safely", () => {
    assert.equal(getCluster({}), "devnet");
    assert.equal(getCluster({ CLUSTER: "devnet" }), "devnet");
  });

  it("blocks mainnet-beta without explicit CONFIRM_MAINNET=YES", () => {
    assert.throws(
      () => getCluster({ CLUSTER: "mainnet-beta" }),
      /SAFETY BLOCK/
    );
    assert.throws(
      () => getCluster({ CLUSTER: "mainnet-beta", CONFIRM_MAINNET: "NO" }),
      /SAFETY BLOCK/
    );
    assert.throws(
      () => getCluster({ CLUSTER: "mainnet-beta", CONFIRM_MAINNET: "yes" }),
      /SAFETY BLOCK/
    );
    assert.equal(
      getCluster({ CLUSTER: "mainnet-beta", CONFIRM_MAINNET: "YES" }),
      "mainnet-beta"
    );
  });

  it("rejects unknown cluster names", () => {
    assert.throws(() => getCluster({ CLUSTER: "testnet" }), /Invalid CLUSTER/);
  });

  it("computes exact BigInt raw token amounts for 1B supply and 6 decimals", () => {
    const supply = parsePositiveWholeBigInt("1000000000", "TOKEN_TOTAL_SUPPLY");
    const raw = toRawAmount(supply, 6);
    assert.equal(raw, 1_000_000_000_000_000n);
    assert.equal(formatRawAmount(raw, 6), "1,000,000,000");
    assert.equal(formatRawAmount(1_234_500n, 6), "1.2345");
  });

  it("calculates exact allocation buckets summing to 100%", () => {
    const total = 1_000_000_000n;
    const publicPool = calculateAllocation(total, 80n);
    const community = calculateAllocation(total, 10n);
    const founder = calculateAllocation(total, 5n);
    const marketing = calculateAllocation(total, 5n);
    assert.equal(publicPool + community + founder + marketing, total);
    assert.equal(publicPool, 800_000_000n);
    assert.equal(community, 100_000_000n);
    assert.equal(founder, 50_000_000n);
    assert.equal(marketing, 50_000_000n);
  });

  it("rejects invalid BigInt inputs and negative/decimal amounts", () => {
    assert.throws(() => parsePositiveWholeBigInt("0", "AMT"), /greater than 0/);
    assert.throws(() => parsePositiveWholeBigInt("-5", "AMT"), /digits only/);
    assert.throws(() => parsePositiveWholeBigInt("10.5", "AMT"), /digits only/);
    assert.throws(() => parsePositiveWholeBigInt("abc", "AMT"), /digits only/);
    assert.throws(() => toRawAmount(-1n, 6), /cannot be negative/);
    assert.throws(() => calculateAllocation(100n, 101n), /Invalid allocation/);
  });

  it("validates token config boundaries", () => {
    const cfg = getTokenConfig({
      TOKEN_NAME: "FALQO",
      TOKEN_SYMBOL: "FALQ",
      TOKEN_DECIMALS: "6",
      TOKEN_TOTAL_SUPPLY: "1000000000",
    });
    assert.equal(cfg.name, "FALQO");
    assert.equal(cfg.symbol, "FALQ");
    assert.equal(cfg.decimals, 6);
    assert.equal(cfg.totalSupply, 1_000_000_000n);

    assert.throws(
      () => getTokenConfig({ TOKEN_DECIMALS: "10" }),
      /Invalid TOKEN_DECIMALS/
    );
    assert.throws(
      () => getTokenConfig({ TOKEN_NAME: "A".repeat(33) }),
      /Invalid TOKEN_NAME/
    );
    assert.throws(
      () => getTokenConfig({ TOKEN_SYMBOL: "TOOLONGSYMBOL" }),
      /Invalid TOKEN_SYMBOL/
    );
  });

  it("validates Solana public keys and rejects malformed addresses", () => {
    const valid = parsePublicKey(
      "11111111111111111111111111111111",
      "SYSTEM_PROGRAM"
    );
    assert.equal(valid.toBase58(), "11111111111111111111111111111111");
    assert.throws(
      () => parsePublicKey("not-a-solana-address", "BAD_WALLET"),
      /Invalid Solana public key/
    );
  });

  it("detects placeholder metadata URIs", () => {
    assert.equal(isPlaceholderUri(""), true);
    assert.equal(isPlaceholderUri("https://example.com/falqo-token.json"), true);
    assert.equal(isPlaceholderUri("ipfs://REPLACE_WITH_LOGO_CID/logo.png"), true);
    assert.equal(
      isPlaceholderUri("ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi"),
      false
    );
  });

  it("blocks insufficient balances", () => {
    assert.doesNotThrow(() => assertSufficientBalance(100n, 100n, "FALQ"));
    assert.throws(
      () => assertSufficientBalance(99n, 100n, "FALQ"),
      /Insufficient FALQ/
    );
  });

  it("generates accurate Solscan explorer links per cluster", () => {
    assert.equal(
      solscanTokenUrl("MINT123", "devnet"),
      "https://solscan.io/token/MINT123?cluster=devnet"
    );
    assert.equal(
      solscanTokenUrl("MINT123", "mainnet-beta"),
      "https://solscan.io/token/MINT123"
    );
    assert.equal(
      solscanTxUrl("SIG456", "devnet"),
      "https://solscan.io/tx/SIG456?cluster=devnet"
    );
  });
});
