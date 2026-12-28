/**
 * Reads runtime secrets safely across both Cloudflare Workers (`cloudflare:workers` env)
 * and standard Node.js / Next.js (`process.env`).
 */
export async function getRuntimeSecret(name: string): Promise<string | undefined> {
  try {
    const cf = await import(/* @vite-ignore */ "cloudflare:workers");
    const envObj = (cf as { env?: Record<string, unknown> }).env;
    const val = envObj?.[name];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  } catch {
    // Running outside Cloudflare Workers runtime (e.g. unit tests)
  }

  try {
    const procVal = process.env[name];
    if (typeof procVal === "string" && procVal.trim().length > 0) {
      return procVal.trim();
    }
  } catch {
    // Ignore if process is unavailable
  }

  return undefined;
}
