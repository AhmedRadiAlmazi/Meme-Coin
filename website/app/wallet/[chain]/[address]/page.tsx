import type { Metadata } from "next";
import WalletPageClient from "@/components/WalletPageClient";

export const metadata: Metadata = {
  title: "Wallet Intelligence — FALQO Radar",
  description: "Read-only public Solana wallet overview with SOL/SPL balances and recent transactions.",
};

export default async function WalletPage({
  params,
}: {
  params: Promise<{ chain: string; address: string }>;
}) {
  const { chain, address } = await params;
  return <WalletPageClient chain={chain} address={address} />;
}
