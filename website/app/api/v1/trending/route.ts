import { NextRequest, NextResponse } from "next/server";
import { fetchDiscoveryTokens } from "@/lib/radar/discovery";

export async function GET(req: NextRequest) {
  const rawLimit = Number(req.nextUrl.searchParams.get("limit") ?? "20");
  const limit = Number.isFinite(rawLimit) ? Math.max(1, Math.min(50, Math.floor(rawLimit))) : 20;
  const envelope = await fetchDiscoveryTokens("trending", limit);

  return NextResponse.json(envelope, {
    status: envelope.ok ? 200 : 503,
    headers: {
      "Cache-Control": envelope.ok
        ? "public, s-maxage=120, stale-while-revalidate=300"
        : "no-store",
    },
  });
}
