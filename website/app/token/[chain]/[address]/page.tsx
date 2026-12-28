import type { Metadata } from "next";
import TokenAnalyticsClient from "@/components/TokenAnalyticsClient";

export const metadata: Metadata = {
  title: "Token Analytics — FALQO Radar",
  description:
    "Read-only Solana SPL & Token-2022 security inspection, market metrics, and transparent risk breakdown.",
};

export default async function TokenPage({
  params,
}: {
  params: Promise<{ chain: string; address: string }>;
}) {
  const { chain, address } = await params;
  return <TokenAnalyticsClient chain={chain} address={address} />;
}
