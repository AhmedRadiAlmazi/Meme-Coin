import { getMint } from "@solana/spl-token";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { publicKey as umiPublicKey } from "@metaplex-foundation/umi";
import {
  fetchMetadataFromSeeds,
  mplTokenMetadata,
} from "@metaplex-foundation/mpl-token-metadata";
import {
  formatRawAmount,
  getConnection,
  getMintPublicKey,
  loadState,
  solscanTokenUrl,
  withRetry,
} from "./config.js";

async function main() {
  const { connection, cluster, rpcUrl } = getConnection();
  const state = loadState();
  const mint = getMintPublicKey(state);
  const strict = process.argv.includes("--strict");
  const mintInfo = await withRetry(() => getMint(connection, mint), {
    label: "getMint",
  });

  const mintRevoked = mintInfo.mintAuthority === null;
  const freezeRevoked = mintInfo.freezeAuthority === null;

  console.log("========================================");
  console.log("  FALQO ($FALQ) ON-CHAIN AUDIT REPORT");
  console.log("========================================");
  console.log("Cluster          :", cluster);
  console.log("Mint Address     :", mint.toBase58());
  console.log("Decimals         :", mintInfo.decimals);
  console.log(
    "Current Supply   :",
    formatRawAmount(mintInfo.supply, mintInfo.decimals)
  );
  console.log(
    "Mint Authority   :",
    mintRevoked ? "REVOKED (Safe)" : `ACTIVE (${mintInfo.mintAuthority!.toBase58()})`
  );
  console.log(
    "Freeze Authority :",
    freezeRevoked
      ? "REVOKED (Safe)"
      : `ACTIVE (${mintInfo.freezeAuthority!.toBase58()})`
  );

  try {
    const umi = createUmi(rpcUrl).use(mplTokenMetadata());
    const metadata = await fetchMetadataFromSeeds(umi, {
      mint: umiPublicKey(mint.toBase58()),
    });
    console.log("Metadata Name    :", metadata.name);
    console.log("Metadata Symbol  :", metadata.symbol);
    console.log("Metadata URI     :", metadata.uri);
    console.log(
      "Metadata Mutable :",
      metadata.isMutable ? "YES (Editable)" : "NO (Locked/Safe)"
    );
    console.log("Update Authority :", metadata.updateAuthority.toString());
  } catch {
    console.log("Metadata         : NOT FOUND (run `npm run create-metadata`)");
  }

  console.log("Solscan          :", solscanTokenUrl(mint.toBase58(), cluster));
  console.log("========================================");

  if (strict && (!mintRevoked || !freezeRevoked)) {
    console.error(
      "STRICT AUDIT FAILED: Mint Authority and Freeze Authority must both be revoked."
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
