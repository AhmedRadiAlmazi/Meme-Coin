import type { Metadata } from "next";
import WalletSearchClient from "@/components/WalletSearchClient";

export const metadata: Metadata = {
  title: "Wallet Intelligence — FALQO Radar",
  description: "Search and inspect any public Solana wallet address in read-only mode.",
};

export default function WalletIndexPage() {
  return <WalletSearchClient defaultChain="solana" />;
}
