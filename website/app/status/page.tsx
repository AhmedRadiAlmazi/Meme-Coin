import type { Metadata } from "next";
import StatusPageClient from "@/components/StatusPageClient";

export const metadata: Metadata = {
  title: "System Status — FALQO Radar",
  description: "Live operational status of FALQO Radar API and data providers.",
};

export default function StatusPage() {
  return <StatusPageClient />;
}
