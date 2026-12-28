"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Database,
  ExternalLink,
  Info,
  Radar,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { content, getLangLocale, t5, type Lang } from "@/lib/i18n";
import { DEVNET_EVIDENCE } from "@/lib/evidence";
import {
  formatCompactUsd,
  formatExactUsd,
  formatHardCapLabel,
  formatPairAge,
  formatRatioPct,
} from "@/lib/radar/format";
import TokenSearchAutocomplete from "@/components/TokenSearchAutocomplete";
import type { InspectPayload } from "@/app/api/inspect/route";

const SAMPLE_MINTS = {
  "mainnet-beta": [
    { label: "USDC", mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
    { label: "wSOL", mint: "So11111111111111111111111111111111111111112" },
  ],
  devnet: [
    { label: "FALQ (Devnet)", mint: DEVNET_EVIDENCE.mintAddress },
    { label: "wSOL", mint: "So11111111111111111111111111111111111111112" },
  ],
};

function fmtUsd(val: number | null) {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val < 0.001) return `$${val.toFixed(8)}`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export default function FalconRadar({
  lang,
  mode = "compact",
}: {
  lang: Lang;
  mode?: "compact" | "full";
}) {
  const t = content[lang].radar;
  const [mint, setMint] = useState("");
  const [cluster, setCluster] = useState<"mainnet-beta" | "devnet">("mainnet-beta");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InspectPayload | null>(null);

  async function runInspect(targetMint: string, targetCluster: "mainnet-beta" | "devnet") {
    const cleaned = targetMint.trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleaned)) {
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

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setMint(text.trim());
        setError(null);
      }
    } catch {
      setError(t.pasteDenied);
    }
  }

  function handleClear() {
    setMint("");
    setError(null);
    setResult(null);
  }

  const riskBadgeClass =
    result?.riskLevel === "lower_risk"
      ? "badge-neutral-risk"
      : result?.riskLevel === "moderate"
        ? "badge-pending"
        : result?.riskLevel === "elevated" || result?.riskLevel === "high"
          ? "badge-danger"
          : "badge-unavailable";

  const riskDisplayKey: keyof typeof t.riskLevels =
    result?.riskLevel === "lower_risk"
      ? "low"
      : result?.riskLevel === "moderate"
        ? "moderate"
        : result?.riskLevel === "elevated" || result?.riskLevel === "high"
          ? "high"
          : "unlisted";

  const isOnChainCheck = (id: string) =>
    id === "mint_authority" ||
    id === "freeze_authority" ||
    id.startsWith("token_2022_");

  const onChainChecks = result?.checks.filter((c) => isOnChainCheck(c.id)) ?? [];
  const marketChecks = result?.checks.filter((c) => !isOnChainCheck(c.id)) ?? [];

  function renderCheckCard(chk: InspectPayload["checks"][number]) {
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
        ? "text-cyan-300"
        : chk.status === "fail"
          ? "text-rose-400"
          : chk.status === "warn"
            ? "text-amber-300"
            : "text-slate-300";

    const label = t.checks[chk.id as keyof typeof t.checks] ?? chk.id;
    const help = t.checkHelp[chk.id as keyof typeof t.checkHelp];

    // Dynamic authority state label — never hardcode "Revoked" when active!
    let authorityStateBadge: string | null = null;
    if (chk.id === "mint_authority" && result) {
      const s = result.security.mintAuthority;
      authorityStateBadge =
        lang === "ar"
          ? s === "revoked"
            ? "ملغاة"
            : s === "active"
              ? "نشطة"
              : "غير معروفة"
          : s === "revoked"
            ? "Revoked"
            : s === "active"
              ? "Active"
              : "Unknown";
    } else if (chk.id === "freeze_authority" && result) {
      const s = result.security.freezeAuthority;
      authorityStateBadge =
        lang === "ar"
          ? s === "revoked"
            ? "ملغاة"
            : s === "active"
              ? "نشطة"
              : "غير معروفة"
          : s === "revoked"
            ? "Revoked"
            : s === "active"
              ? "Active"
              : "Unknown";
    }

    return (
      <div
        key={chk.id}
        className="card-surface flex h-full flex-col justify-between gap-2 rounded-xl p-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${tone}`} />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold text-white">{label}</span>
              {authorityStateBadge && (
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    chk.status === "pass"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : chk.status === "fail"
                        ? "bg-rose-500/15 text-rose-300"
                        : "bg-slate-700/80 text-slate-300"
                  }`}
                >
                  {authorityStateBadge}
                </span>
              )}
            </div>
          </div>
          <span className="font-mono-num shrink-0 rounded bg-slate-800/80 px-1.5 py-0.5 text-xs text-slate-200">
            {chk.points}/{chk.maxPoints}
          </span>
        </div>
        {help && <p className="text-xs leading-relaxed text-[var(--text-muted)]">{help}</p>}
      </div>
    );
  }

  return (
    <section
      id="radar"
      className={mode === "full" ? "py-8 sm:py-12" : "py-10 sm:py-12"}
    >
      {/* Header Row with Space-Radar Motif */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-0.5 text-xs font-semibold text-cyan-300">
            <Radar className="h-3.5 w-3.5" />
            {t.badge}
          </div>
          <h2
            className={`font-display font-bold text-white ${
              mode === "full" ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"
            }`}
          >
            {t.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {t.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Subtle animated cosmic radar scope */}
          <div
            aria-hidden="true"
            className="relative hidden h-14 w-14 shrink-0 items-center justify-center rounded-full border border-cyan-400/30 bg-[#081224] sm:flex"
          >
            <span className="h-8 w-8 rounded-full border border-cyan-400/20" />
            <span className="absolute h-1.5 w-1.5 rounded-full bg-cyan-400" />
            <span
              className="animate-radar-sweep absolute inset-0 rounded-full"
              style={{
                background:
                  "conic-gradient(from 0deg, rgba(34,211,238,0.28), transparent 65deg)",
              }}
            />
          </div>
          {mode === "compact" && (
            <Link href="/radar" className="btn-secondary shrink-0 text-xs">
              {t.openFullPage}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* Quick Navigation Pills to Radar Platform Pages */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          href="/discover"
          className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200 transition hover:border-cyan-400 hover:bg-cyan-500/20"
        >
          {t5(lang, { en: "Discover", ar: "اكتشاف العملات", zh: "发现代币", es: "Descubrir", ru: "Обзор" })}
          <ArrowUpRight className="h-3 w-3" />
        </Link>
        <Link
          href="/compare"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
        >
          {t5(lang, { en: "Compare", ar: "مقارنة العملات", zh: "代币对比", es: "Comparar", ru: "Сравнение" })}
          <ArrowUpRight className="h-3 w-3" />
        </Link>
        <Link
          href="/watchlists"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white"
        >
          {t5(lang, { en: "Watchlists", ar: "قوائم المراقبة", zh: "自选列表", es: "Seguimiento", ru: "Избранное" })}
          <ArrowUpRight className="h-3 w-3" />
        </Link>
        <Link
          href="/status"
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/50 hover:text-white"
        >
          {t5(lang, { en: "Status", ar: "حالة النظام", zh: "系统状态", es: "Estado", ru: "Статус" })}
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>

      {/* Control Panel */}
      <form onSubmit={handleSubmit} className="card-surface mt-6 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row">
          {/* Name / Symbol / Mint Search Autocomplete */}
          <TokenSearchAutocomplete
            lang={lang}
            chain={cluster === "devnet" ? "solana-devnet" : "solana"}
            initialValue={mint}
            onInputChange={(val) => setMint(val)}
            onSelect={(hit) => {
              setMint(hit.address);
              runInspect(hit.address, cluster);
            }}
          />

          {/* Cluster Segmented Toggle */}
          <div
            role="group"
            aria-label={t.clusterLabel}
            className="flex w-full shrink-0 rounded-xl border border-slate-700 bg-[#070b16] p-1 sm:inline-flex sm:w-auto"
          >
            {(["mainnet-beta", "devnet"] as const).map((c) => {
              const active = cluster === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCluster(c)}
                  className={`flex-1 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:flex-none ${
                    active
                      ? c === "devnet"
                        ? "bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40"
                        : "bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-400/40"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {c === "mainnet-beta" ? t.mainnetOption : t.devnetOption}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary btn-sheen shrink-0"
          >
            <Radar className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {loading ? t.inspecting : t.inspectBtn}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[var(--text-muted)]">
            <span>{t.quickTry}</span>
            {SAMPLE_MINTS[cluster].map((sample) => (
              <button
                key={`${cluster}-${sample.label}`}
                type="button"
                onClick={() => {
                  setMint(sample.mint);
                  runInspect(sample.mint, cluster);
                }}
                className="font-mono-num rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs text-cyan-200 transition hover:border-cyan-400/60 hover:text-white"
              >
                {sample.label}
              </button>
            ))}
          </div>
          {cluster === "devnet" && (
            <span className="text-amber-300/95">{t.devnetMarketNote}</span>
          )}
        </div>
      </form>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2.5 rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-rose-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading Skeleton State */}
      {loading && (
        <div className="mt-6 space-y-4" aria-busy="true" aria-label={t.inspecting}>
          <div className="card-surface rounded-2xl p-5">
            <div className="skeleton h-6 w-48" />
            <div className="skeleton mt-3 h-4 w-full max-w-md" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((k) => (
              <div key={k} className="card-surface rounded-xl p-4">
                <div className="skeleton h-5 w-36" />
                <div className="skeleton mt-2 h-3 w-full" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !result && !error && (
        <div className="card-surface mt-6 flex flex-col items-center justify-center rounded-2xl border-dashed border-slate-700 px-6 py-10 text-center">
          <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
            <Radar className="h-6 w-6" />
          </div>
          <h3 className="font-display text-base font-bold text-white">{t.emptyTitle}</h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
            {t.emptyBody}
          </p>
        </div>
      )}

      {/* Inspection Results */}
      {!loading && result && (
        <div className="mt-6 space-y-5">
          {!result.foundOnChain &&
            !result.warnings.some((w) => w.toLowerCase().includes("rpc unavailable")) && (
              <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-sm text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{t.notFound}</span>
              </div>
            )}

          {result.foundOnChain && !result.isMintAccount && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-sm text-amber-200">
              <Info className="h-4 w-4 shrink-0" />
              <span>{t.notMint}</span>
            </div>
          )}

          {result.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              {result.warnings.join(" ")}
            </div>
          )}

          {/* Summary Banner */}
          <div className="card-surface rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-xl font-bold text-white">
                    {result.market?.name || t.unknownToken}
                  </h3>
                  {result.market?.symbol && (
                    <bdi
                      dir="ltr"
                      className="font-mono-num rounded bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300"
                    >
                      ${result.market.symbol}
                    </bdi>
                  )}
                  <span
                    className={`status-badge ${
                      result.cluster === "devnet" ? "badge-pending" : "badge-planned"
                    }`}
                  >
                    {result.cluster === "devnet" ? t.devnetOption : t.mainnetOption}
                  </span>
                  <span className="font-mono-num rounded bg-slate-800 px-2 py-0.5 text-xs text-cyan-200">
                    {result.program}
                  </span>
                </div>
                <p className="font-mono-num break-all text-xs text-[var(--text-muted)]">
                  {result.mint}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="text-end">
                  <div className="text-xs text-[var(--text-muted)]">{t.scoreLabel}</div>
                  <div className="font-mono-num text-2xl font-extrabold text-white">
                    {result.score !== null ? (
                      <>
                        {result.score}
                        <span className="text-sm font-medium text-slate-400">/100</span>
                      </>
                    ) : (
                      <span>—</span>
                    )}
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {t5(lang, { en: "Coverage", ar: "التغطية", zh: "覆盖率", es: "Cobertura", ru: "Покрытие" })}
                  </div>
                  <div className="font-mono-num text-sm font-bold text-cyan-300">
                    {Math.round(result.dataCoverage * 100)}%
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {t5(lang, { en: "Confidence", ar: "الثقة", zh: "置信度", es: "Confianza", ru: "Доверие" })}
                  </div>
                  <div className="font-mono-num text-sm font-bold text-amber-300">
                    {Math.round(result.dataConfidence * 100)}%
                  </div>
                </div>
                <span className={`status-badge ${riskBadgeClass}`}>
                  {result.riskLevel === "lower_risk" ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  )}
                  {t.riskLevels[riskDisplayKey]}
                </span>
              </div>
            </div>

            <p className="mt-3 border-t border-slate-800/80 pt-3 text-xs text-[var(--text-secondary)]">
              {t.riskExplainers[riskDisplayKey]}{" "}
              {Math.round(result.dataCoverage * 100) < 100 && (
                <span className="text-cyan-200/90">
                  {t5(lang, {
                    en: `Score covers checked factors only; ${100 - Math.round(result.dataCoverage * 100)}% of risk factors were not evaluated.`,
                    ar: `النتيجة تخص المؤشرات التي تم فحصها فقط. لم يتم تقييم ${100 - Math.round(result.dataCoverage * 100)}% من عوامل المخاطر.`,
                    zh: `评分仅覆盖已检查的指标，仍有 ${100 - Math.round(result.dataCoverage * 100)}% 的风险因素未评估。`,
                    es: `La puntuación solo cubre factores evaluados; el ${100 - Math.round(result.dataCoverage * 100)}% no fue evaluado.`,
                    ru: `Оценка охватывает только проверенные факторы; ${100 - Math.round(result.dataCoverage * 100)}% факторов не оценивались.`,
                  })}
                </span>
              )}
            </p>
            {result.hardCapsApplied?.length > 0 && (
              <div className="mt-2 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {result.hardCapsApplied.map((cap) => formatHardCapLabel(cap, lang)).join(" · ")}
              </div>
            )}

            {/* Data Source & Timestamp */}
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-cyan-400" />
                {t.sourceLabel}:{" "}
                <strong className="font-medium text-slate-200">
                  {result.cluster === "mainnet-beta" ? t.sourceBoth : t.sourceRpcOnly}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                {t.checkedAtLabel}:{" "}
                <span className="font-mono-num text-slate-200">
                  {new Date(result.checkedAt).toLocaleString(getLangLocale(lang))}
                </span>
              </span>
              {result.cached && (
                <span className="status-badge badge-unavailable">
                  {t5(lang, { en: "Cached snapshot", ar: "لقطة مخبأة مؤقتاً", zh: "缓存快照", es: "Instantánea en caché", ru: "Кэшированный снимок" })}
                </span>
              )}
            </div>
          </div>

          {/* Grouped Check 1: On-Chain Authority */}
          {onChainChecks.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-display text-sm font-bold text-cyan-200">
                {t.groupOnChain}
              </h4>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {onChainChecks.map(renderCheckCard)}
              </div>
            </div>
          )}

          {/* Grouped Check 2: Market Health */}
          {marketChecks.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-display text-sm font-bold text-indigo-200">
                {t.groupMarket}
              </h4>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {marketChecks.map(renderCheckCard)}
              </div>
            </div>
          )}

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-[var(--text-muted)]">{t.metrics.supply}</div>
              <div className="font-mono-num mt-1 text-base font-bold text-white">
                {result.totalSupply ?? "—"}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-[var(--text-muted)]">{t.metrics.decimals}</div>
              <div className="font-mono-num mt-1 text-base font-bold text-white">
                {result.decimals ?? "—"}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4" title={formatExactUsd(result.market?.priceUsd)}>
              <div className="text-xs text-[var(--text-muted)]">{t.metrics.price}</div>
              <div className="font-mono-num mt-1 text-base font-bold text-white">
                {formatCompactUsd(result.market?.priceUsd)}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4" title={formatExactUsd(result.market?.marketCap ?? result.market?.fdv)}>
              <div className="text-xs text-[var(--text-muted)]">{t.metrics.marketCap}</div>
              <div className="font-mono-num mt-1 text-base font-bold text-white">
                {formatCompactUsd(result.market?.marketCap ?? result.market?.fdv)}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4" title={formatExactUsd(result.market?.liquidityUsd)}>
              <div className="text-xs text-[var(--text-muted)]">{t.metrics.liquidity}</div>
              <div className="font-mono-num mt-1 text-base font-bold text-white">
                {formatCompactUsd(result.market?.liquidityUsd)}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-[var(--text-muted)]">{t.metrics.liqRatio}</div>
              <div className="font-mono-num mt-1 text-base font-bold text-white">
                {formatRatioPct(result.market?.liquidityToMcapPct)}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4" title={formatExactUsd(result.market?.volume24hUsd)}>
              <div className="text-xs text-[var(--text-muted)]">{t.metrics.volume24h}</div>
              <div className="font-mono-num mt-1 text-base font-bold text-white">
                {formatCompactUsd(result.market?.volume24hUsd)}
              </div>
            </div>
            <div className="card-surface rounded-xl p-4">
              <div className="text-xs text-[var(--text-muted)]">{t.metrics.pairAge}</div>
              <div className="font-mono-num mt-1 text-base font-bold text-white">
                {formatPairAge(result.market?.pairAgeHours, lang)}
              </div>
            </div>
          </div>

          {/* External Verification Links + Disclaimer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
            <div className="flex flex-wrap gap-2">
              <a
                href={result.links.solscan}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Solscan ({result.cluster === "devnet" ? "Devnet" : "Mainnet"})
                <ExternalLink className="h-3 w-3" />
              </a>
              {result.links.dexscreener && (
                <a
                  href={result.links.dexscreener}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  DexScreener <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {result.links.rugcheck && (
                <a
                  href={result.links.rugcheck}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  RugCheck <ExternalLink className="h-3 w-3" />
                </a>
              )}
              <Link
                href={`/token/${result.cluster === "devnet" ? "solana-devnet" : "solana"}/${encodeURIComponent(result.mint)}`}
                className="btn-secondary border-cyan-400/40 px-3 py-1.5 text-xs text-cyan-200 hover:border-cyan-400"
              >
                {t5(lang, { en: "Full Analytics", ar: "التحليل التفصيلي", zh: "完整分析", es: "Análisis completo", ru: "Полная аналитика" })}{" "}
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>
            <p className="max-w-lg text-xs text-[var(--text-muted)]">{t.disclaimer}</p>
          </div>
        </div>
      )}
    </section>
  );
}
