"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  Radar,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { content, type Lang } from "@/lib/i18n";
import type { InspectPayload } from "@/app/api/inspect/route";

const SAMPLE_MINTS = {
  "mainnet-beta": [
    { label: "USDC", mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
    { label: "wSOL", mint: "So11111111111111111111111111111111111111112" },
  ],
  devnet: [
    { label: "wSOL", mint: "So11111111111111111111111111111111111111112" },
  ],
};

function fmtUsd(val: number | null) {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val < 0.001) return `$${val.toFixed(8)}`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export default function FalconRadar({ lang }: { lang: Lang }) {
  const t = content[lang].radar;
  const [mint, setMint] = useState("");
  const [cluster, setCluster] = useState<"mainnet-beta" | "devnet">("mainnet-beta");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InspectPayload | null>(null);

  async function runInspect(targetMint: string, targetCluster: "mainnet-beta" | "devnet") {
    const cleaned = targetMint.trim();
    if (!cleaned) {
      setError(t.invalidMint);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/inspect?mint=${encodeURIComponent(cleaned)}&cluster=${encodeURIComponent(targetCluster)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || t.requestFailed);
        setResult(null);
      } else {
        setResult(data as InspectPayload);
      }
    } catch {
      setError(t.requestFailed);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    runInspect(mint, cluster);
  }

  const riskBadgeClass =
    result?.riskLevel === "low"
      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
      : result?.riskLevel === "moderate"
        ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
        : result?.riskLevel === "high"
          ? "border-red-400/40 bg-red-500/15 text-red-300"
          : "border-slate-600 bg-slate-700/60 text-slate-300";

  const riskLabel = result ? t.riskLevels[result.riskLevel] : "";

  return (
    <section id="radar" className="border-t border-slate-800/80 py-14">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-0.5 text-xs font-medium text-cyan-300">
            <Radar className="h-3.5 w-3.5" />
            {t.badge}
          </div>
          <h2 className="text-2xl font-bold text-white sm:text-3xl">{t.title}</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">{t.subtitle}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card-surface mt-6 rounded-2xl p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 start-3.5" />
            <input
              type="text"
              value={mint}
              onChange={(e) => setMint(e.target.value)}
              placeholder={t.placeholder}
              spellCheck={false}
              autoComplete="off"
              className="w-full rounded-xl border border-slate-700 bg-cosmic-950 py-2.5 pe-4 ps-10 font-mono text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>

          <select
            value={cluster}
            onChange={(e) => {
              const next = e.target.value === "devnet" ? "devnet" : "mainnet-beta";
              setCluster(next);
            }}
            aria-label={t.clusterLabel}
            className="rounded-xl border border-slate-700 bg-cosmic-950 px-3.5 py-2.5 text-sm text-slate-200 focus:border-cyan-400/60 focus:outline-none"
          >
            <option value="mainnet-beta">Mainnet</option>
            <option value="devnet">Devnet</option>
          </select>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-cosmic-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <Radar className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {loading ? t.inspecting : t.inspectBtn}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span>{t.quickTry}</span>
          {SAMPLE_MINTS[cluster].map((sample) => (
            <button
              key={`${cluster}-${sample.label}`}
              type="button"
              onClick={() => {
                setMint(sample.mint);
                runInspect(sample.mint, cluster);
              }}
              className="rounded-md border border-slate-700 bg-slate-800/70 px-2 py-0.5 font-mono text-xs text-cyan-300 transition hover:border-cyan-400/50 hover:text-white"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </form>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-500/10 p-3.5 text-sm text-red-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="mt-6 space-y-4">
          {!result.foundOnChain && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t.notFound}</span>
            </div>
          )}

          {result.foundOnChain && !result.isMintAccount && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-sm text-amber-200">
              <Info className="h-4 w-4 shrink-0" />
              <span>{t.notMint}</span>
            </div>
          )}

          {result.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs text-amber-200">
              {result.warnings.join(" ")}
            </div>
          )}

          {/* Top Summary */}
          <div className="card-surface flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-white">
                  {result.market?.name || t.unknownToken}
                </h3>
                {result.market?.symbol && (
                  <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
                    ${result.market.symbol}
                  </span>
                )}
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
                  {result.cluster}
                </span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-cyan-300">
                  {result.program}
                </span>
              </div>
              <p className="break-all font-mono text-xs text-slate-400">{result.mint}</p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-end">
                <div className="text-xs text-slate-400">{t.scoreLabel}</div>
                <div className="text-2xl font-extrabold text-white">
                  {result.score}
                  <span className="text-sm font-medium text-slate-500">/100</span>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${riskBadgeClass}`}
              >
                {result.riskLevel === "low" ? (
                  <ShieldCheck className="h-3.5 w-3.5" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                {riskLabel}
              </span>
            </div>
          </div>

          {/* Checks Grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.checks.map((chk) => {
              const Icon =
                chk.status === "pass"
                  ? CheckCircle2
                  : chk.status === "fail"
                    ? XCircle
                    : chk.status === "warn"
                      ? AlertTriangle
                      : Info;
              const tone =
                chk.status === "pass"
                  ? "text-emerald-400"
                  : chk.status === "fail"
                    ? "text-red-400"
                    : chk.status === "warn"
                      ? "text-amber-400"
                      : "text-slate-400";
              return (
                <div
                  key={chk.id}
                  className="card-surface flex items-center justify-between gap-3 rounded-xl p-4"
                >
                  <div className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 shrink-0 ${tone}`} />
                    <span className="text-sm text-slate-200">
                      {t.checks[chk.id as keyof typeof t.checks] ?? chk.id}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-400">
                    {chk.points}/{chk.maxPoints}
                  </span>
                </div>
              );
            })}
          </div>

          {/* On-chain + Market Metrics */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-slate-400">{t.metrics.supply}</div>
              <div className="mt-1 text-base font-bold text-white">
                {result.totalSupply ?? "—"}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-slate-400">{t.metrics.decimals}</div>
              <div className="mt-1 text-base font-bold text-white">
                {result.decimals ?? "—"}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-slate-400">{t.metrics.price}</div>
              <div className="mt-1 text-base font-bold text-white">
                {fmtUsd(result.market?.priceUsd ?? null)}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-slate-400">{t.metrics.marketCap}</div>
              <div className="mt-1 text-base font-bold text-white">
                {fmtUsd(result.market?.marketCap ?? result.market?.fdv ?? null)}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-slate-400">{t.metrics.liquidity}</div>
              <div className="mt-1 text-base font-bold text-white">
                {fmtUsd(result.market?.liquidityUsd ?? null)}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-slate-400">{t.metrics.liqRatio}</div>
              <div className="mt-1 text-base font-bold text-white">
                {result.market?.liquidityToMcapPct != null
                  ? `${result.market.liquidityToMcapPct}%`
                  : "—"}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-slate-400">{t.metrics.volume24h}</div>
              <div className="mt-1 text-base font-bold text-white">
                {fmtUsd(result.market?.volume24hUsd ?? null)}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-slate-400">{t.metrics.pairAge}</div>
              <div className="mt-1 text-base font-bold text-white">
                {result.market?.pairAgeHours != null
                  ? `${result.market.pairAgeHours}h`
                  : "—"}
              </div>
            </div>
          </div>

          {/* Links + Disclaimer */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <a
                href={result.links.solscan}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-cosmic-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white"
              >
                Solscan <ExternalLink className="h-3 w-3" />
              </a>
              {result.links.dexscreener && (
                <a
                  href={result.links.dexscreener}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-cosmic-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white"
                >
                  DexScreener <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {result.links.rugcheck && (
                <a
                  href={result.links.rugcheck}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-cosmic-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-white"
                >
                  RugCheck <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <p className="text-xs text-slate-500">{t.disclaimer}</p>
          </div>
        </div>
      )}
    </section>
  );
}
