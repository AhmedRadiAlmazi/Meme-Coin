import type { Metadata } from "next";
import AlertsPageClient from "@/components/AlertsPageClient";

export const metadata: Metadata = {
  title: "Local Alerts — FALQO Radar",
  description: "Browser-local token price and liquidity alerts with zero server tracking.",
};

export default function AlertsPage() {
  return <AlertsPageClient />;
}
