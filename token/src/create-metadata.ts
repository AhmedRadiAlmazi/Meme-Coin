import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  createSignerFromKeypair,
  keypairIdentity,
  publicKey as umiPublicKey,
} from "@metaplex-foundation/umi";
import {
  createMetadataAccountV3,
  fetchMetadataFromSeeds,
  findMetadataPda,
  mplTokenMetadata,
} from "@metaplex-foundation/mpl-token-metadata";
import bs58 from "bs58";
import {
  getCluster,
  getDeployerKeypair,
  getMintPublicKey,
  getRpcUrl,
  getTokenConfig,
  isPlaceholderUri,
  loadState,
  saveState,
  solscanTxUrl,
} from "./config.js";

async function main() {
  const cluster = getCluster();
  const rpcUrl = getRpcUrl(cluster);
  const deployer = getDeployerKeypair();
  const state = loadState();
  const mint = getMintPublicKey(state);
  const { name, symbol, metadataUri } = getTokenConfig();
  const allowPlaceholder = process.argv.includes("--allow-placeholder");

  if (!metadataUri) {
    throw new Error("METADATA_URI is required in .env before creating metadata.");
  }
  if (isPlaceholderUri(metadataUri) && !allowPlaceholder) {
    throw new Error(
      `SAFETY BLOCK: METADATA_URI "${metadataUri}" looks like a placeholder. Upload metadata/token.json to IPFS first (or pass --allow-placeholder on devnet only).`
    );
  }
  if (cluster === "mainnet-beta" && isPlaceholderUri(metadataUri)) {
    throw new Error("Placeholder METADATA_URI is strictly forbidden on mainnet-beta.");
  }

  const umi = createUmi(rpcUrl).use(mplTokenMetadata());
  const umiKeypair = umi.eddsa.createKeypairFromSecretKey(deployer.secretKey);
  umi.use(keypairIdentity(createSignerFromKeypair(umi, umiKeypair)));

  const mintUmi = umiPublicKey(mint.toBase58());
  const metadataPda = findMetadataPda(umi, { mint: mintUmi });

  // Guard against duplicate creation
  try {
    const existing = await fetchMetadataFromSeeds(umi, { mint: mintUmi });
    console.log("Metadata already exists on-chain:", existing.publicKey.toString());
    console.log("Name:", existing.name, "| Symbol:", existing.symbol, "| URI:", existing.uri);
    return;
  } catch {
    // Expected when metadata does not exist yet
  }

  console.log(`Creating Metaplex metadata on ${cluster}...`);
  console.log(`Name   : ${name}`);
  console.log(`Symbol : ${symbol}`);
  console.log(`URI    : ${metadataUri}`);

  const tx = await createMetadataAccountV3(umi, {
    metadata: metadataPda,
    mint: mintUmi,
    mintAuthority: umi.identity,
    payer: umi.identity,
    updateAuthority: umi.identity,
    data: {
      name,
      symbol,
      uri: metadataUri,
      sellerFeeBasisPoints: 0,
      creators: null,
      collection: null,
      uses: null,
    },
    isMutable: true, // Locked in revoke-authority.ts when REVOKE_UPDATE_AUTHORITY=true
    collectionDetails: null,
  }).sendAndConfirm(umi);

  const signature = bs58.encode(tx.signature);
  const verified = await fetchMetadataFromSeeds(umi, { mint: mintUmi });

  saveState({
    metadataPda: metadataPda[0].toString(),
    metadataUri,
    signatures: { createMetadata: signature },
  });

  console.log("=== METADATA CREATED & VERIFIED ===");
  console.log("Metadata PDA:", metadataPda[0].toString());
  console.log("On-chain    :", `${verified.name} (${verified.symbol}) -> ${verified.uri}`);
  console.log("Tx          :", solscanTxUrl(signature, cluster));
  console.log("Next step   : run `npm run distribute`");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
