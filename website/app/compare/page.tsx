import type { Metadata } from "next";
import ComparePageClient from "@/components/ComparePageClient";

export const metadata: Metadata = {
  title: "Compare Tokens — FALQO Radar",
  description: "Compare 2 to 5 Solana tokens side-by-side on market data, authorities, and risk metrics.",
};

export default function ComparePage() {
  return <ComparePageClient />;
}
