import fs from "node:fs";
import { Keypair } from "@solana/web3.js";
import bs58 from "bs58";
import { DEVNET_WALLET_FILE, STATE_DIR, getCluster } from "./config.js";

async function main() {
  const cluster = getCluster();
  if (cluster !== "devnet") {
    throw new Error("generate-wallet.ts is strictly for devnet testing.");
  }

  fs.mkdirSync(STATE_DIR, { recursive: true });
  const keypair = Keypair.generate();
  const payload = {
    publicKey: keypair.publicKey.toBase58(),
    secretKey: Array.from(keypair.secretKey),
    createdAt: new Date().toISOString(),
  };

  fs.writeFileSync(DEVNET_WALLET_FILE, JSON.stringify(payload, null, 2), "utf8");

  console.log("=== DEVNET WALLET GENERATED ===");
  console.log("Public Key :", keypair.publicKey.toBase58());
  console.log("Saved to   :", DEVNET_WALLET_FILE);
  console.log("Base58 Key :", bs58.encode(keypair.secretKey));
  console.log("");
  console.log("WARNING: DEVNET ONLY. Never send real funds to this wallet.");
  console.log("Next step: run `npm run airdrop` to fund it with free Devnet SOL.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
