import {
  AuthorityType,
  getMint,
  setAuthority,
} from "@solana/spl-token";
import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  createSignerFromKeypair,
  keypairIdentity,
  publicKey as umiPublicKey,
} from "@metaplex-foundation/umi";
import {
  fetchMetadataFromSeeds,
  mplTokenMetadata,
  updateMetadataAccountV2,
} from "@metaplex-foundation/mpl-token-metadata";
import bs58 from "bs58";
import {
  getConnection,
  getDeployerKeypair,
  getMintPublicKey,
  loadState,
  saveState,
  solscanTxUrl,
  withRetry,
} from "./config.js";

async function main() {
  const { connection, cluster, rpcUrl } = getConnection();
  const deployer = getDeployerKeypair();
  const state = loadState();
  const mint = getMintPublicKey(state);
  const signatures: Record<string, string> = {};

  const mintInfo = await withRetry(() => getMint(connection, mint), {
    label: "getMint",
  });

  if (mintInfo.mintAuthority) {
    console.log("Revoking Mint Authority (IRREVERSIBLE)...");
    const sig = await withRetry(
      () =>
        setAuthority(
          connection,
          deployer,
          mint,
          deployer,
          AuthorityType.MintTokens,
          null
        ),
      { label: "revokeMintAuthority" }
    );
    signatures.revokeMintAuthority = sig;
    console.log("Mint Authority revoked ->", solscanTxUrl(sig, cluster));
  } else {
    console.log("Mint Authority already revoked (null).");
  }

  if (mintInfo.freezeAuthority) {
    console.log("Revoking Freeze Authority (IRREVERSIBLE)...");
    const sig = await withRetry(
      () =>
        setAuthority(
          connection,
          deployer,
          mint,
          deployer,
          AuthorityType.FreezeAccount,
          null
        ),
      { label: "revokeFreezeAuthority" }
    );
    signatures.revokeFreezeAuthority = sig;
    console.log("Freeze Authority revoked ->", solscanTxUrl(sig, cluster));
  } else {
    console.log("Freeze Authority already revoked (null).");
  }

  // Re-fetch on-chain state to verify authorities are actually null
  const verifiedMint = await withRetry(() => getMint(connection, mint), {
    label: "verifyAuthorities",
  });
  if (verifiedMint.mintAuthority !== null) {
    throw new Error("VERIFICATION FAILED: Mint Authority is still active!");
  }
  if (verifiedMint.freezeAuthority !== null) {
    throw new Error("VERIFICATION FAILED: Freeze Authority is still active!");
  }

  const shouldLockMetadata =
    (process.env.REVOKE_UPDATE_AUTHORITY ?? "false").trim().toLowerCase() ===
    "true";

  if (shouldLockMetadata) {
    console.log("Locking Metaplex metadata (isMutable = false, IRREVERSIBLE)...");
    const umi = createUmi(rpcUrl).use(mplTokenMetadata());
    const umiKeypair = umi.eddsa.createKeypairFromSecretKey(deployer.secretKey);
    umi.use(keypairIdentity(createSignerFromKeypair(umi, umiKeypair)));

    const mintUmi = umiPublicKey(mint.toBase58());
    const metadata = await fetchMetadataFromSeeds(umi, { mint: mintUmi });

    if (!metadata.isMutable) {
      console.log("Metadata is already locked (immutable).");
    } else {
      const tx = await updateMetadataAccountV2(umi, {
        metadata: metadata.publicKey,
        updateAuthority: umi.identity,
        data: {
          name: metadata.name,
          symbol: metadata.symbol,
          uri: metadata.uri,
          sellerFeeBasisPoints: metadata.sellerFeeBasisPoints,
          creators: metadata.creators,
          collection: metadata.collection,
          uses: metadata.uses,
        },
        newUpdateAuthority: null,
        primarySaleHappened: metadata.primarySaleHappened,
        isMutable: false,
      }).sendAndConfirm(umi);

      const sig = bs58.encode(tx.signature);
      signatures.lockMetadata = sig;

      const verifiedMeta = await fetchMetadataFromSeeds(umi, { mint: mintUmi });
      if (verifiedMeta.isMutable) {
        throw new Error("VERIFICATION FAILED: Metadata is still mutable!");
      }
      console.log("Metadata locked (immutable) ->", solscanTxUrl(sig, cluster));
    }
  } else {
    console.log(
      "Skipping Metadata lock (set REVOKE_UPDATE_AUTHORITY=true after verifying logo & metadata)."
    );
  }

  saveState({ signatures });
  console.log("=== AUTHORITY UPDATE & VERIFICATION COMPLETE ===");
  console.log("Next step: run `npm run verify-token -- --strict`");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
