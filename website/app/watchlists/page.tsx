import type { Metadata } from "next";
import WatchlistsPageClient from "@/components/WatchlistsPageClient";

export const metadata: Metadata = {
  title: "Watchlists — FALQO Radar",
  description: "Local browser-based watchlists with JSON export and zero login required.",
};

export default function WatchlistsPage() {
  return <WatchlistsPageClient />;
}
