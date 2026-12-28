import { NextResponse } from "next/server";
import { budgetManager } from "@/lib/radar/budget";

export async function GET() {
  const providers = budgetManager.getPublicHealthSnapshot();
  const hasDown = providers.some((p) => p.status === "down");
  const hasDegraded = providers.some((p) => p.status === "degraded");
  const overall = hasDown ? "degraded" : hasDegraded ? "degraded" : "operational";

  return NextResponse.json(
    {
      ok: true,
      service: "falqo-radar",
      status: overall,
      checkedAt: new Date().toISOString(),
      providers,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    }
  );
}
