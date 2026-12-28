import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import { getConnection, getDeployerKeypair, withRetry } from "./config.js";

async function main() {
  const { connection, cluster } = getConnection();
  if (cluster !== "devnet") {
    throw new Error("Airdrop is only available on devnet.");
  }

  const deployer = getDeployerKeypair();
  console.log(
    "Requesting 2 SOL airdrop on devnet for:",
    deployer.publicKey.toBase58()
  );

  try {
    const sig = await withRetry(
      () =>
        connection.requestAirdrop(deployer.publicKey, 2 * LAMPORTS_PER_SOL),
      { retries: 2, delayMs: 2000, label: "devnet-airdrop" }
    );
    const latestBlockhash = await connection.getLatestBlockhash("confirmed");
    await connection.confirmTransaction(
      {
        signature: sig,
        blockhash: latestBlockhash.blockhash,
        lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
      },
      "confirmed"
    );

    const balance = await connection.getBalance(deployer.publicKey, "confirmed");
    console.log("Airdrop confirmed:", sig);
    console.log("New Balance:", balance / LAMPORTS_PER_SOL, "SOL");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.includes("429") ||
      msg.includes("410") ||
      msg.toLowerCase().includes("faucet is closed") ||
      msg.toLowerCase().includes("limit")
    ) {
      console.error("Devnet RPC faucet is unavailable (HTTP 410/429).");
      console.error(
        `Fund manually via https://faucet.solana.com for address: ${deployer.publicKey.toBase58()}`
      );
      process.exit(1);
    }
    throw err;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
