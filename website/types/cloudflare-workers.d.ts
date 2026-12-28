/**
 * Minimal ambient declaration for Cloudflare Workers virtual module.
 * Allows `tsc --noEmit` to typecheck `lib/radar/env.ts` cleanly in both
 * local development and CI environments without requiring generated artifacts.
 */
declare module "cloudflare:workers" {
  export const env: Record<string, string | undefined>;
}
