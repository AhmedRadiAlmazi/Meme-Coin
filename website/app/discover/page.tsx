import type { Metadata } from "next";
import DiscoverPageClient from "@/components/DiscoverPageClient";

export const metadata: Metadata = {
  title: "Discover Tokens — FALQO Radar",
  description: "Discover trending, new, and high-volume Solana tokens with transparent criteria.",
};

export default function DiscoverPage() {
  return <DiscoverPageClient />;
}
