import { createMint } from "@solana/spl-token";
import {
  getConnection,
  getDeployerKeypair,
  getTokenConfig,
  loadState,
  saveState,
  solscanTokenUrl,
  withRetry,
} from "./config.js";

async function main() {
  const { connection, cluster, rpcUrl } = getConnection();
  const deployer = getDeployerKeypair();
  const { decimals, totalSupply } = getTokenConfig();
  const forceNew = process.argv.includes("--force");
  const existing = loadState();

  if (existing.mintAddress && existing.cluster === cluster && !forceNew) {
    console.error(
      `SAFETY BLOCK: Mint already exists for ${cluster}: ${existing.mintAddress}`
    );
    console.error(
      "To avoid duplicate token creation, re-running is blocked. Pass `--force` only if you intentionally want a separate test mint."
    );
    process.exit(1);
  }

  console.log(`Cluster  : ${cluster} (${rpcUrl})`);
  console.log(`Deployer : ${deployer.publicKey.toBase58()}`);
  console.log(`Decimals : ${decimals}`);

  const mint = await withRetry(
    () =>
      createMint(
        connection,
        deployer,
        deployer.publicKey, // initial mintAuthority (revoked in revoke-authority.ts)
        deployer.publicKey, // initial freezeAuthority (revoked in revoke-authority.ts)
        decimals
      ),
    { retries: 3, delayMs: 1500, label: "createMint" }
  );

  const mintAddress = mint.toBase58();
  saveState({
    cluster,
    mintAddress,
    deployer: deployer.publicKey.toBase58(),
    decimals,
    totalSupply: totalSupply.toString(),
    signatures: forceNew ? {} : undefined,
  });

  console.log("=== SPL MINT CREATED ===");
  console.log("Mint Address:", mintAddress);
  console.log("Explorer    :", solscanTokenUrl(mintAddress, cluster));
  console.log("Next step   : run `npm run mint-supply`");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
