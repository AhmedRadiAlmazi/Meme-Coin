import type { Metadata } from "next";
import RadarPageClient from "@/components/RadarPageClient";

export const metadata: Metadata = {
  title: "FALQO Radar — Solana Token Inspector (Read-Only)",
  description:
    "Inspect any Solana SPL Mint address for Mint/Freeze authorities, supply, liquidity ratio, pair age, and buy/sell balance. Zero wallet connection required.",
};

export default function RadarPage() {
  return <RadarPageClient />;
}
