"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Globe,
  MessageCircle,
  Radar,
  RefreshCw,
  ShieldCheck,
  Lock,
  Rocket,
  Activity,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import { content, type Lang } from "@/lib/i18n";
import type { TokenStatsPayload } from "@/app/api/token-stats/route";
import FalconRadar from "@/components/FalconRadar";
import Reveal from "@/components/Reveal";
import CosmicBackdrop from "@/components/CosmicBackdrop";

const SECTION_IDS = [
  "story",
  "radar",
  "tokenomics",
  "security",
  "roadmap",
] as const;

type SectionId = (typeof SECTION_IDS)[number];

const ALLOCATION_DATA = [
  { key: "public", pct: 80, color: "#00C8E5", en: "Public & Liquidity", ar: "السيولة والتوزيع العام" },
  { key: "community", pct: 10, color: "#34D399", en: "Community Rewards", ar: "مكافآت المجتمع" },
  { key: "founder", pct: 5, color: "#F4C44E", en: "Founder", ar: "المؤسس" },
  { key: "marketing", pct: 5, color: "#7868E6", en: "Dev & Marketing", ar: "التطوير والتسويق" },
] as const;

const MISSION_ICONS = [Wrench, Rocket, Users, Sparkles] as const;

function fmtUsd(val: number | null) {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val < 0.001) return `$${val.toFixed(8)}`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

const STATUS_LABELS: Record<Lang, Record<string, string>> = {
  en: {
    pending: "Pending",
    revoked: "Revoked",
    active: "Active",
    locked: "Locked",
    mutable: "Mutable",
    platform_managed: "Platform Managed",
    unknown: "Unknown",
  },
  ar: {
    pending: "قيد الانتظار",
    revoked: "ملغاة (آمن)",
    active: "نشطة",
    locked: "مقفلة (آمن)",
    mutable: "قابلة للتعديل",
    platform_managed: "مُدارة بالمنصة",
    unknown: "غير معروف",
  },
};

export default function FalqoSite() {
  const [lang, setLang] = useState<Lang>("en");
  const [stats, setStats] = useState<TokenStatsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>("story");
  const [scrollPct, setScrollPct] = useState(0);

  const t = content[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
  }, [lang, t.dir]);

  useEffect(() => {
    function handleScroll() {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      setScrollPct(total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0);

      const anchor = window.scrollY + 140;
      let current: SectionId = SECTION_IDS[0];
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= anchor) {
          current = id;
        }
      }
      setActiveSection(current);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  async function loadStats() {
    setLoading(true);
    try {
      const res = await fetch("/api/token-stats");
      const data = (await res.json()) as TokenStatsPayload;
      setStats(data);
    } catch {
      setStats(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
  }, []);

  const mintAddress = stats?.mintAddress ?? null;
  const isLive = stats?.status === "live" && Boolean(mintAddress);
  const supplyDisplay =
    stats?.totalSupply
      ? lang === "ar"
        ? stats.totalSupply.replace("(Planned)", "(مخطط)")
        : stats.totalSupply
      : lang === "ar"
        ? "1,000,000,000 (مخطط)"
        : "1,000,000,000 (Planned)";

  function handleCopy() {
    if (!mintAddress) return;
    navigator.clipboard.writeText(mintAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div dir={t.dir} className="cosmic-grid relative min-h-screen bg-[#080d19] text-[#f5f7fa]">
      <CosmicBackdrop />

      {/* Sticky Header with Scroll-Spy */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#080d19]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#" className="flex items-center gap-2.5 font-bold tracking-tight">
            <img
              src="/branding/logo.png"
              alt="FALQO logo"
              className="h-9 w-9 rounded-full border border-[#f4c44e]/50 object-cover shadow-md shadow-[#f4c44e]/15"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
            <span className="font-display text-lg text-white">FALQO</span>
            <span
              dir="ltr"
              className="font-mono-num inline-block rounded bg-[#f4c44e]/15 px-1.5 py-0.5 text-xs font-semibold text-[#f4c44e]"
            >
              $FALQ
            </span>
          </a>

          <nav className="hidden items-center gap-1 text-sm text-slate-300 md:flex">
            {(
              [
                ["story", t.nav.story],
                ["radar", t.nav.radar],
                ["tokenomics", t.nav.tokenomics],
                ["security", t.nav.security],
                ["roadmap", t.nav.roadmap],
              ] as Array<[SectionId, string]>
            ).map(([id, label]) => {
              const active = activeSection === id;
              return (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-current={active ? "true" : undefined}
                  className={`nav-pill ${active ? "nav-pill-active font-semibold" : "hover:text-white"}`}
                >
                  {label}
                </a>
              );
            })}
          </nav>

          <button
            onClick={() => setLang(lang === "en" ? "ar" : "en")}
            className="btn-sheen inline-flex items-center gap-1.5 rounded-lg border border-slate-600/80 bg-[#131e35] px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:border-[#00c8e5]/60 hover:text-white"
          >
            <Globe className="h-3.5 w-3.5 text-[#00c8e5]" />
            {t.nav.switchLabel}
          </button>
        </div>
        <div className="h-[2px] w-full bg-slate-900/80">
          <div
            className="h-full bg-gradient-to-r from-[#f4c44e] via-[#00c8e5] to-[#7868e6] transition-[width] duration-100 ease-out"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        {/* 1. HERO — Cosmic Scene (Mascot floating freely, no box!) */}
        <section className="relative grid items-center gap-10 py-14 md:grid-cols-12 md:py-20">
          <div className="animate-fade-up space-y-6 md:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f4c44e]/35 bg-[#f4c44e]/10 px-3.5 py-1 text-xs font-medium text-[#f4c44e]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#f4c44e] opacity-75" />
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    isLive ? "bg-emerald-400" : "bg-[#f4c44e]"
                  }`}
                />
              </span>
              {isLive ? t.statusLive : t.statusBadge}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline gap-3">
                <span
                  dir="ltr"
                  className="font-display bg-gradient-to-r from-[#f5f7fa] via-[#f4c44e] to-[#00c8e5] bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-7xl"
                >
                  FALQO
                </span>
                <span
                  dir="ltr"
                  className="font-mono-num inline-block rounded-lg border border-[#00c8e5]/30 bg-[#00c8e5]/10 px-2.5 py-1 text-sm font-bold text-[#00c8e5]"
                >
                  $FALQ
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
                {t.heroTitle}
              </h1>
            </div>

            <p className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {t.heroSubtitle}
            </p>

            {/* Mint Address */}
            <div className="card-surface max-w-xl rounded-xl p-4">
              <div className="mb-1 text-xs font-medium text-slate-300">
                {t.mintLabel}
              </div>
              {mintAddress ? (
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono-num truncate text-xs text-[#00c8e5] sm:text-sm">
                    {mintAddress}
                  </code>
                  <button
                    onClick={handleCopy}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-700"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? t.copied : t.copy}
                  </button>
                </div>
              ) : (
                <p className="text-sm text-[#f4c44e]">{t.mintPending}</p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              {isLive && stats?.dexUrl ? (
                <a
                  href={stats.dexUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-sheen inline-flex items-center gap-2 rounded-xl bg-[#f4c44e] px-5 py-3 text-sm font-bold text-[#080d19] transition hover:brightness-110"
                >
                  {t.ctaBuyLive}
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <button
                  disabled
                  className="inline-flex cursor-not-allowed items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/75 px-5 py-3 text-sm font-semibold text-slate-300"
                >
                  <Lock className="h-4 w-4" />
                  {t.ctaBuyDisabled}
                </button>
              )}

              <a
                href="#radar"
                className="btn-sheen inline-flex items-center gap-2 rounded-xl border border-[#00c8e5]/50 bg-[#00c8e5]/15 px-5 py-3 text-sm font-semibold text-[#00c8e5] transition hover:bg-[#00c8e5]/25"
              >
                <Radar className="h-4 w-4" />
                {lang === "ar" ? "جرّب عين الصقر" : "Try FALQO Radar"}
              </a>
            </div>
          </div>

          {/* Open Cosmic Mascot Scene */}
          <div className="animate-fade-up-delay relative flex items-center justify-center md:col-span-5">
            <div className="relative flex h-80 w-80 items-center justify-center sm:h-[420px] sm:w-[420px]">
              {/* Orbital Rings */}
              <div className="animate-spin-slow pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#00c8e5]/30" />
              <div className="pointer-events-none absolute inset-6 rounded-full border border-[#7868e6]/25" />
              <div className="animate-ring-expand pointer-events-none absolute inset-10 rounded-full border border-[#f4c44e]/35" />
              {/* Golden rim glow behind the falcon */}
              <div className="animate-glow-pulse pointer-events-none absolute inset-12 rounded-full bg-gradient-to-tr from-[#f4c44e]/35 via-[#00c8e5]/25 to-[#7868e6]/20 blur-3xl" />
              {/* Floating mini planets */}
              <span className="pointer-events-none absolute top-6 right-12 h-3.5 w-3.5 rounded-full bg-[#f4c44e] shadow-lg shadow-[#f4c44e]/60" />
              <span className="pointer-events-none absolute bottom-10 left-8 h-2.5 w-2.5 rounded-full bg-[#00c8e5] shadow-lg shadow-[#00c8e5]/60" />
              <span className="pointer-events-none absolute top-1/2 left-1 h-2 w-2 rounded-full bg-[#7868e6] shadow-lg shadow-[#7868e6]/60" />
              {/* Mascot integrated seamlessly */}
              <img
                src="/branding/mascot.png"
                alt="FALQO Space Falcon Mascot"
                className="animate-falcon-float relative z-10 h-64 w-64 rounded-full object-cover shadow-2xl shadow-[#00c8e5]/20 sm:h-80 sm:w-80"
                style={{
                  maskImage: "radial-gradient(circle, black 62%, transparent 98%)",
                  WebkitMaskImage: "radial-gradient(circle, black 62%, transparent 98%)",
                }}
              />
            </div>
          </div>
        </section>

        {/* 2. STORY — Editorial Split Layout (distinct from card grids) */}
        <section id="story" className="border-t border-slate-800/80 py-16">
          <Reveal>
            <div className="grid items-center gap-8 md:grid-cols-12">
              <div className="space-y-3 md:col-span-5">
                <div className="text-xs font-semibold uppercase tracking-widest text-[#f4c44e]">
                  {lang === "ar" ? "الهوية والقصة" : "Origin Story"}
                </div>
                <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                  {t.story.title}
                </h2>
                <p className="text-sm text-[#00c8e5]">
                  {lang === "ar" ? "صقر فضائي بطموح كبير وانضباط هندسي." : "Space falcon energy meets engineering discipline."}
                </p>
              </div>
              <div className="space-y-4 border-[#00c8e5]/40 md:col-span-7 md:border-s-2 md:ps-8">
                <p className="text-base leading-relaxed text-slate-200 sm:text-lg">
                  {t.story.p1}
                </p>
                <p className="text-base leading-relaxed text-slate-300">
                  {t.story.p2}
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* 3. FALQO RADAR | عين الصقر — Promoted Command-Center Identity */}
        <div className="relative my-6 rounded-3xl border border-[#00c8e5]/30 bg-gradient-to-b from-[#0d1930]/90 to-[#080d19]/90 p-1 shadow-2xl shadow-[#00c8e5]/10">
          <div className="rounded-[22px] bg-[#080d19]/60 px-4 sm:px-8">
            <Reveal>
              <FalconRadar lang={lang} />
            </Reveal>
          </div>
        </div>

        {/* 4. TOKENOMICS — Visual Donut + Progress Bars */}
        <section id="tokenomics" className="border-t border-slate-800/80 py-16">
          <Reveal>
            <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#7868e6]">
              {lang === "ar" ? "هيكلة المعروض" : "Supply Architecture"}
            </div>
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              {t.tokenomics.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">{t.tokenomics.subtitle}</p>
          </Reveal>

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <div className="card-surface card-hover flex h-full flex-col justify-between rounded-2xl p-6">
                <div className="mb-4 text-sm font-semibold text-white">
                  {lang === "ar"
                    ? "توزيع المعروض (مسار اختبار Devnet)"
                    : "Supply Distribution (Devnet Test Model)"}
                </div>
                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <svg viewBox="0 0 120 120" className="h-36 w-36 shrink-0 -rotate-90">
                    {(() => {
                      const r = 46;
                      const c = 2 * Math.PI * r;
                      let offset = 0;
                      return ALLOCATION_DATA.map((seg) => {
                        const dash = (seg.pct / 100) * c;
                        const el = (
                          <circle
                            key={seg.key}
                            cx="60"
                            cy="60"
                            r={r}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="14"
                            strokeDasharray={`${dash} ${c - dash}`}
                            strokeDashoffset={-offset}
                          />
                        );
                        offset += dash;
                        return el;
                      });
                    })()}
                    <circle cx="60" cy="60" r="34" fill="#080d19" />
                  </svg>
                  <div className="w-full space-y-2.5 text-sm">
                    {ALLOCATION_DATA.map((seg) => (
                      <div key={seg.key} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 text-slate-200">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: seg.color }}
                            />
                            {seg[lang]}
                          </span>
                          <span className="font-mono-num font-bold text-white">{seg.pct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-3">
              {t.tokenomics.items.map((item, idx) => (
                <Reveal key={item.label} delay={idx * 40}>
                  <div className="card-surface card-hover h-full rounded-xl p-5">
                    <div className="text-xs text-slate-300">{item.label}</div>
                    <div className="font-mono-num mt-1 text-base font-bold text-white">
                      {item.value}
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          <Reveal delay={80}>
            <p className="mt-5 rounded-xl border border-[#00c8e5]/30 bg-[#00c8e5]/5 p-4 text-sm text-slate-200">
              {t.tokenomics.note}
            </p>
          </Reveal>
        </section>

        {/* 5. TRANSPARENCY & SECURITY CENTER */}
        <section id="security" className="border-t border-slate-800/80 py-16">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Reveal>
              <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                {lang === "ar" ? "الأمان والشفافية" : "Trust & Verification"}
              </div>
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                {t.security.title}
              </h2>
            </Reveal>
            <button
              onClick={loadStats}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-600/80 bg-[#131e35] px-3 py-2 text-xs font-medium text-slate-100 hover:border-[#00c8e5]/60 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {t.dashboard.refresh}
            </button>
          </div>

          {/* 3 Security Pillars */}
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {t.security.cards.map((card, idx) => (
              <Reveal key={card.title} delay={idx * 60}>
                <div className="card-surface card-security h-full rounded-2xl p-6">
                  <div className="mb-3 inline-flex rounded-xl bg-emerald-500/10 p-2.5 ring-1 ring-emerald-400/30">
                    <ShieldCheck className="h-6 w-6 text-emerald-400" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200">{card.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Pre-launch Readiness OR Live Dashboard */}
          <div id="dashboard" className="mt-8">
            {!mintAddress ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#f4c44e]/35 bg-[#f4c44e]/10 p-6">
                  <div className="flex items-center gap-2 font-semibold text-[#f4c44e]">
                    <Activity className="h-5 w-5" />
                    {t.dashboard.preLaunchTitle}
                  </div>
                  <p className="mt-2 text-sm text-slate-100">
                    {t.dashboard.preLaunchBody}
                  </p>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { en: "SPL Scripts & Guards", ar: "سكريبتات SPL والحماية", pct: 100 },
                      { en: "Security Tests (11/11)", ar: "اختبارات الأمان (11/11)", pct: 100 },
                      { en: "Live Devnet Verification", ar: "التحقق الحي على Devnet", pct: 100 },
                      { en: "Mainnet Fair Launch", ar: "الإطلاق الرسمي (Mainnet)", pct: 0 },
                    ].map((item) => (
                      <div
                        key={item.en}
                        className="rounded-xl border border-slate-700/70 bg-[#080d19]/70 p-3.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-200">{item[lang]}</span>
                          <span
                            className={`font-mono-num font-bold ${
                              item.pct === 100 ? "text-emerald-400" : "text-[#f4c44e]"
                            }`}
                          >
                            {item.pct === 100 ? "100%" : lang === "ar" ? "بانتظار" : "Pending"}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              item.pct === 100 ? "bg-emerald-400" : "bg-[#f4c44e]/40"
                            }`}
                            style={{ width: `${item.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <details className="card-surface group rounded-2xl">
                  <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-medium text-slate-200 hover:text-white">
                    <span>
                      {lang === "ar"
                        ? "معاينة خانات السوق المباشر (تتفعّل تلقائياً بعد الإطلاق الرسمي)"
                        : "Preview live market metric slots (auto-activate after official launch)"}
                    </span>
                    <ChevronDown className="h-4 w-4 text-[#00c8e5] transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="border-t border-slate-800/80 p-5">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {[
                        [t.dashboard.metrics.price, "—"],
                        [t.dashboard.metrics.marketCap, "—"],
                        [t.dashboard.metrics.fdv, "—"],
                        [t.dashboard.metrics.liquidity, "—"],
                        [t.dashboard.metrics.volume24h, "—"],
                        [t.dashboard.metrics.change24h, "—"],
                        [t.dashboard.metrics.holders, "—"],
                        [t.dashboard.metrics.txns24h, "—"],
                        [t.dashboard.metrics.supply, supplyDisplay],
                      ].map(([label, val]) => (
                        <div key={label} className="rounded-xl border border-slate-800 bg-[#080d19]/60 p-3">
                          <div className="text-xs text-slate-300">{label}</div>
                          <div className="font-mono-num mt-1 text-base font-bold text-white">{val}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </details>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    [t.dashboard.metrics.price, fmtUsd(stats?.priceUsd ?? null)],
                    [t.dashboard.metrics.marketCap, fmtUsd(stats?.marketCap ?? null)],
                    [t.dashboard.metrics.fdv, fmtUsd(stats?.fdv ?? null)],
                    [t.dashboard.metrics.liquidity, fmtUsd(stats?.liquidityUsd ?? null)],
                    [t.dashboard.metrics.volume24h, fmtUsd(stats?.volume24hUsd ?? null)],
                    [
                      t.dashboard.metrics.change24h,
                      stats?.priceChange24h != null ? `${stats.priceChange24h.toFixed(2)}%` : "—",
                    ],
                    [
                      t.dashboard.metrics.holders,
                      stats?.holders != null ? stats.holders.toLocaleString("en-US") : "—",
                    ],
                    [
                      t.dashboard.metrics.txns24h,
                      stats?.buys24h != null && stats?.sells24h != null
                        ? `${stats.buys24h} / ${stats.sells24h}`
                        : "—",
                    ],
                    [t.dashboard.metrics.supply, supplyDisplay],
                  ].map(([label, val]) => (
                    <div key={label} className="card-surface rounded-xl p-4">
                      <div className="text-xs text-slate-300">{label}</div>
                      <div className="font-mono-num mt-1 text-xl font-bold text-white">{val}</div>
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    [t.dashboard.securityStatus.mint, stats?.security.mintAuthority ?? "pending"],
                    [t.dashboard.securityStatus.freeze, stats?.security.freezeAuthority ?? "pending"],
                    [t.dashboard.securityStatus.metadata, stats?.security.metadataMutable ?? "pending"],
                    [t.dashboard.securityStatus.lp, stats?.security.liquidityProtection ?? "pending"],
                  ].map(([label, status]) => (
                    <div key={label} className="card-surface flex items-center justify-between rounded-xl p-4">
                      <span className="text-xs text-slate-300">{label}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          status === "revoked" || status === "locked"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : status === "active"
                              ? "bg-red-500/15 text-red-300"
                              : "bg-slate-700/70 text-slate-200"
                        }`}
                      >
                        {STATUS_LABELS[lang][status] ?? status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {stats?.lastUpdated && (
              <p className="font-mono-num mt-3 text-center text-xs text-slate-400">
                {t.dashboard.lastUpdated}:{" "}
                {new Date(stats.lastUpdated).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}
              </p>
            )}
          </div>
        </section>

        {/* 6. FALQO MISSION ROADMAP — Cosmic Space Timeline */}
        <section id="roadmap" className="border-t border-slate-800/80 py-16">
          <Reveal>
            <div className="mb-2 text-xs font-semibold uppercase tracking-widest text-[#f4c44e]">
              {lang === "ar" ? "مسار الرحلة" : "Flight Plan"}
            </div>
            <h2 className="font-display mb-10 text-3xl font-bold text-white sm:text-4xl">
              {t.roadmap.title}
            </h2>
          </Reveal>

          <div className="relative space-y-6 before:absolute before:top-4 before:bottom-4 before:start-5 before:w-px before:bg-gradient-to-b before:from-emerald-400 before:via-[#00c8e5] before:to-[#f4c44e]/40 md:grid md:grid-cols-4 md:gap-5 md:space-y-0 md:before:top-5 md:before:bottom-auto md:before:start-6 md:before:end-6 md:before:h-px md:before:w-auto md:before:bg-gradient-to-r">
            {t.roadmap.steps.map((step, idx) => {
              const Icon = MISSION_ICONS[idx] ?? Rocket;
              const isDone = idx < 2;
              const isActive = idx === 2;
              return (
                <Reveal key={step.phase} delay={idx * 50} className="relative ps-14 md:ps-0 md:pt-14">
                  <div
                    className={`absolute start-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border-2 shadow-lg md:start-4 ${
                      isDone
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-emerald-500/20"
                        : isActive
                          ? "border-[#00c8e5] bg-[#00c8e5]/20 text-[#00c8e5] shadow-[#00c8e5]/30"
                          : "border-[#f4c44e]/50 bg-[#131e35] text-[#f4c44e]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="space-y-1.5">
                    <div
                      className={`text-xs font-bold ${
                        isDone
                          ? "text-emerald-400"
                          : isActive
                            ? "text-[#00c8e5]"
                            : "text-[#f4c44e]"
                      }`}
                    >
                      {step.phase}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-300">{step.desc}</p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* 7. COMMUNITY HUB */}
        <section className="border-t border-slate-800/80 py-16">
          <Reveal>
            <div className="overflow-hidden rounded-3xl border border-[#7868e6]/30 bg-gradient-to-r from-[#131e35] via-[#181c3a] to-[#0d2233] p-8 text-center sm:p-12">
              <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-[#7868e6]/40 bg-[#7868e6]/15 px-3 py-1 text-xs font-semibold text-[#c4b5fd]">
                <Users className="h-3.5 w-3.5" />
                {lang === "ar" ? "مجتمع FALQO" : "FALQO Crew"}
              </div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-4xl">
                {lang === "ar" ? "كن جزءاً من الطاقم قبل الإقلاع" : "Join the Crew Before Liftoff"}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-slate-200 sm:text-base">
                {lang === "ar"
                  ? "سيتم التحقق من الحسابات الرسمية على X وTelegram ونشرها هنا قبل أي إطلاق رسمي لحماية المجتمع من الانتحال."
                  : "Official X and Telegram channels will be verified and published right here prior to launch to protect the crew from copycats."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-xl border border-slate-600/80 bg-[#080d19]/70 px-5 py-2.5 text-sm font-medium text-slate-200">
                  <span className="font-bold text-white">𝕏</span> Twitter / X
                  <span className="rounded bg-[#f4c44e]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#f4c44e]">
                    {lang === "ar" ? "قريباً" : "Soon"}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl border border-slate-600/80 bg-[#080d19]/70 px-5 py-2.5 text-sm font-medium text-slate-200">
                  <MessageCircle className="h-4 w-4 text-[#00c8e5]" /> Telegram
                  <span className="rounded bg-[#f4c44e]/15 px-1.5 py-0.5 text-[11px] font-semibold text-[#f4c44e]">
                    {lang === "ar" ? "قريباً" : "Soon"}
                  </span>
                </span>
              </div>
            </div>
          </Reveal>
        </section>

        {/* 8. FAQ & RISK DISCLOSURE */}
        <section id="faq" className="border-t border-slate-800/80 py-14">
          <Reveal>
            <h2 className="font-display mb-6 text-2xl font-bold text-white sm:text-3xl">
              {t.faq.title}
            </h2>
          </Reveal>
          <div className="space-y-3">
            {t.faq.items.map((item) => (
              <details key={item.q} className="card-surface group rounded-2xl">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-semibold text-white">
                  <span className="flex items-center gap-2.5 text-sm sm:text-base">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00c8e5]" />
                    {item.q}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-open:rotate-180" />
                </summary>
                <p className="border-t border-slate-800/80 px-5 py-4 text-sm leading-relaxed text-slate-200">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <Reveal>
          <section className="mb-14 rounded-2xl border border-[#f4c44e]/35 bg-[#f4c44e]/10 p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#f4c44e]">
              <AlertTriangle className="h-5 w-5" />
              {t.risk.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-100">
              {t.risk.text}
            </p>
          </section>
        </Reveal>
      </main>

      <footer className="relative z-10 border-t border-slate-800/80 bg-[#080d19]/90 py-8 text-center text-xs text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4">
          <div className="flex flex-wrap items-center justify-center gap-5">
            <a href="#story" className="hover:text-white">{t.nav.story}</a>
            <a href="#radar" className="hover:text-[#00c8e5]">{t.nav.radar}</a>
            <a href="#tokenomics" className="hover:text-white">{t.nav.tokenomics}</a>
            <a href="#roadmap" className="hover:text-white">{t.nav.roadmap}</a>
            <a href="#faq" className="hover:text-white">{t.nav.faq}</a>
          </div>
          <p className="text-slate-400">{t.footer.rights}</p>
        </div>
      </footer>
    </div>
  );
}
