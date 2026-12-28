import {
  getMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
} from "@solana/spl-token";
import {
  formatRawAmount,
  getConnection,
  getDeployerKeypair,
  getMintPublicKey,
  getTokenConfig,
  loadState,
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
  const { decimals, totalSupply, symbol } = getTokenConfig();

  const existingMint = await withRetry(() => getMint(connection, mint), {
    label: "getMint",
  });

  if (!existingMint.mintAuthority) {
    throw new Error(
      "Mint Authority is already revoked (null). Additional minting is permanently disabled."
    );
  }

  if (existingMint.supply > 0n) {
    throw new Error(
      `SAFETY BLOCK: Duplicate mint prevented. Mint already has supply=${formatRawAmount(existingMint.supply, existingMint.decimals)} ${symbol}.`
    );
  }

  const rawSupply = toRawAmount(totalSupply, decimals);
  console.log(
    `Minting ${formatRawAmount(rawSupply, decimals)} ${symbol} on ${cluster}...`
  );

  const deployerAta = await withRetry(
    () =>
      getOrCreateAssociatedTokenAccount(
        connection,
        deployer,
        mint,
        deployer.publicKey
      ),
    { label: "getOrCreateATA" }
  );

  const sig = await withRetry(
    () => mintTo(connection, deployer, mint, deployerAta.address, deployer, rawSupply),
    { label: "mintTo" }
  );

  // Verify on-chain supply matches exact BigInt target
  const verifiedMint = await withRetry(() => getMint(connection, mint), {
    label: "verifyMintSupply",
  });
  if (verifiedMint.supply !== rawSupply) {
    throw new Error(
      `Supply verification mismatch: expected ${rawSupply.toString()}, got ${verifiedMint.supply.toString()}.`
    );
  }

  saveState({
    signatures: { mintSupply: sig },
  });

  console.log("=== SUPPLY MINTED & VERIFIED ===");
  console.log("Mint Address:", mint.toBase58());
  console.log("Deployer ATA:", deployerAta.address.toBase58());
  console.log(
    "Verified    :",
    `${formatRawAmount(verifiedMint.supply, verifiedMint.decimals)} ${symbol}`
  );
  console.log("Tx          :", solscanTxUrl(sig, cluster));
  console.log(
    "Next step   : update METADATA_URI in .env, then run `npm run create-metadata`"
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
