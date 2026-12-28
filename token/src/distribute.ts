import { Keypair, PublicKey } from "@solana/web3.js";
import {
  getAccount,
  getOrCreateAssociatedTokenAccount,
  transfer,
} from "@solana/spl-token";
import {
  assertSufficientBalance,
  calculateAllocation,
  formatRawAmount,
  getConnection,
  getDeployerKeypair,
  getMintPublicKey,
  getTokenConfig,
  loadState,
  parsePublicKey,
  saveState,
  solscanTxUrl,
  toRawAmount,
  withRetry,
} from "./config.js";

function resolveRecipient(envKey: string, label: string, cluster: string): PublicKey {
  const value = process.env[envKey]?.trim();
  if (value && value.length > 0) {
    return parsePublicKey(value, envKey);
  }
  if (cluster !== "devnet") {
    throw new Error(`Missing ${envKey} in .env for mainnet distribution.`);
  }
  const temp = Keypair.generate().publicKey;
  console.log(`[Devnet test] Generated temporary ${label} address: ${temp.toBase58()}`);
  return temp;
}

async function main() {
  const { connection, cluster } = getConnection();
  const deployer = getDeployerKeypair();
  const state = loadState();
  const mint = getMintPublicKey(state);
  const { decimals, totalSupply, symbol } = getTokenConfig();
  const force = process.argv.includes("--force");

  const sourceAta = await withRetry(
    () =>
      getOrCreateAssociatedTokenAccount(
        connection,
        deployer,
        mint,
        deployer.publicKey
      ),
    { label: "getSourceATA" }
  );

  // Devnet educational allocation: 10% community, 5% founder, 5% dev/marketing (80% stays in deployer)
  const allocations: Array<{ label: string; envKey: string; percent: bigint }> = [
    { label: "Community Rewards", envKey: "COMMUNITY_WALLET", percent: 10n },
    { label: "Founder", envKey: "FOUNDER_WALLET", percent: 5n },
    { label: "Dev & Marketing", envKey: "DEV_MARKETING_WALLET", percent: 5n },
  ];

  const totalRequiredRaw = allocations.reduce(
    (sum, item) => sum + toRawAmount(calculateAllocation(totalSupply, item.percent), decimals),
    0n
  );
  assertSufficientBalance(sourceAta.amount, totalRequiredRaw, `${symbol} deployer balance`);

  const signatures: Record<string, string> = {};

  for (const item of allocations) {
    const recipient = resolveRecipient(item.envKey, item.label, cluster);
    const wholeTokens = calculateAllocation(totalSupply, item.percent);
    const rawAmount = toRawAmount(wholeTokens, decimals);

    const destAta = await withRetry(
      () =>
        getOrCreateAssociatedTokenAccount(
          connection,
          deployer,
          mint,
          recipient
        ),
      { label: `getDestATA-${item.envKey}` }
    );

    if (destAta.amount > 0n && !force) {
      console.log(
        `SKIP ${item.label}: recipient ${recipient.toBase58()} already holds ${formatRawAmount(destAta.amount, decimals)} ${symbol} (use --force to override).`
      );
      continue;
    }

    const sig = await withRetry(
      () =>
        transfer(
          connection,
          deployer,
          sourceAta.address,
          destAta.address,
          deployer,
          rawAmount
        ),
      { label: `transfer-${item.envKey}` }
    );

    const verifiedDest = await getAccount(connection, destAta.address);
    const key = `distribute_${item.envKey.toLowerCase()}`;
    signatures[key] = sig;

    console.log(
      `Sent ${item.percent}% (${formatRawAmount(rawAmount, decimals)} ${symbol}) to ${item.label} | Verified Balance: ${formatRawAmount(verifiedDest.amount, decimals)} -> ${solscanTxUrl(sig, cluster)}`
    );
  }

  saveState({ signatures });
  console.log("=== DISTRIBUTION COMPLETE ===");
  console.log("Remaining ~80% in deployer wallet for Devnet liquidity/burn testing.");
  console.log("Next step: run `npm run burn-tokens`");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
