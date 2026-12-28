import {
  burn,
  getMint,
  getOrCreateAssociatedTokenAccount,
} from "@solana/spl-token";
import {
  assertSufficientBalance,
  formatRawAmount,
  getConnection,
  getDeployerKeypair,
  getMintPublicKey,
  getTokenConfig,
  loadState,
  parsePositiveWholeBigInt,
  saveState,
  solscanTxUrl,
  toRawAmount,
  withRetry,
} from "./config.js";

async function main() {
  const { connection, cluster } = getConnection();
  const deployer = getDeployerKeypair();
  const state = loadState();
  const mint = getMintPublicKey(state);
  const { decimals, symbol } = getTokenConfig();

  const burnWhole = parsePositiveWholeBigInt(
    process.env.BURN_TEST_AMOUNT ?? "1000",
    "BURN_TEST_AMOUNT"
  );
  const rawBurn = toRawAmount(burnWhole, decimals);

  const deployerAta = await withRetry(
    () =>
      getOrCreateAssociatedTokenAccount(
        connection,
        deployer,
        mint,
        deployer.publicKey
      ),
    { label: "getDeployerATA" }
  );

  assertSufficientBalance(deployerAta.amount, rawBurn, `${symbol} balance to burn`);
  const beforeMint = await getMint(connection, mint);

  console.log(
    `Burning ${formatRawAmount(rawBurn, decimals)} ${symbol} on ${cluster}...`
  );
  const sig = await withRetry(
    () => burn(connection, deployer, deployerAta.address, mint, deployer, rawBurn),
    { label: "burn" }
  );

  const afterMint = await getMint(connection, mint);
  if (afterMint.supply !== beforeMint.supply - rawBurn) {
    throw new Error(
      `Burn verification mismatch: before=${beforeMint.supply}, after=${afterMint.supply}, burned=${rawBurn}.`
    );
  }

  saveState({ signatures: { burnTest: sig } });

  console.log("=== BURN COMPLETE & VERIFIED ===");
  console.log("Burned Amount  :", `${formatRawAmount(rawBurn, decimals)} ${symbol}`);
  console.log(
    "Supply Before  :",
    `${formatRawAmount(beforeMint.supply, beforeMint.decimals)} ${symbol}`
  );
  console.log(
    "Supply After   :",
    `${formatRawAmount(afterMint.supply, afterMint.decimals)} ${symbol}`
  );
  console.log("Tx             :", solscanTxUrl(sig, cluster));
  console.log("Next step      : run `npm run revoke-authority`");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
