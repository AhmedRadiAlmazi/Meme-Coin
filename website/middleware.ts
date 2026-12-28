import { NextRequest, NextResponse } from "next/server";
import { budgetManager } from "@/lib/radar/budget";

/**
 * Security headers + privacy-preserving per-client rate limiting middleware.
 * Runs across both Next.js and Vinext / Cloudflare Workers.
 *
 * CSP starts in Report-Only mode so preview testing can verify zero broken
 * scripts/styles/charts/fonts before switching to enforcing mode.
 */
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://dd.dexscreener.com https://cdn.dexscreener.com https://assets.coingecko.com https://coin-images.coingecko.com https://raw.githubusercontent.com https://arweave.net https://ipfs.io https://cloudflare-ipfs.com",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

function coarseClientKey(req: NextRequest): string {
  const raw =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  // Privacy-preserving simple non-reversible hash (no raw IP kept in memory)
  let h = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `c_${(h >>> 0).toString(16)}`;
}

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  res.headers.set("Content-Security-Policy-Report-Only", CSP_REPORT_ONLY);
  return res;
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/api/")) {
    const clientKey = coarseClientKey(req);
    // Stricter bucket for heavy upstream endpoints; lighter bucket for health
    const isHealth = pathname === "/api/v1/health";
    const isCompare = pathname === "/api/v1/compare";
    const maxRequests = isHealth ? 60 : isCompare ? 12 : 30;
    const windowMs = 60_000;
    const bucket = isHealth ? "health" : isCompare ? "compare" : "api";

    const rl = budgetManager.checkClientRateLimit(clientKey, bucket, maxRequests, windowMs);
    if (!rl.allowed) {
      const blocked = NextResponse.json(
        {
          ok: false,
          errors: [
            {
              code: "RATE_LIMITED",
              message: "Rate limit exceeded. Please wait before sending more requests.",
            },
          ],
        },
        { status: 429 }
      );
      blocked.headers.set("Retry-After", String(rl.retryAfterSeconds));
      blocked.headers.set("X-RateLimit-Remaining", "0");
      return applySecurityHeaders(blocked);
    }

    const res = NextResponse.next();
    res.headers.set("X-RateLimit-Remaining", String(rl.remaining));
    return applySecurityHeaders(res);
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|branding/).*)"],
};
