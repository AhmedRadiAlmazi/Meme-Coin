import type { Metadata } from "next";
import WalletSearchClient from "@/components/WalletSearchClient";

export const metadata: Metadata = {
  title: "Wallet Intelligence — FALQO Radar",
  description: "Search and inspect any public Solana wallet address in read-only mode.",
};

export default async function WalletChainIndexPage({
  params,
}: {
  params: Promise<{ chain: string }>;
}) {
  const { chain } = await params;
  return (
    <WalletSearchClient
      defaultChain={chain === "solana-devnet" ? "solana-devnet" : "solana"}
    />
  );
}
