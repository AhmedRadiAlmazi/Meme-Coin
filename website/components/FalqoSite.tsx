"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Lock,
  Menu,
  MessageCircle,
  Radar,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { content, getLangLocale, isValidLang, t5, type Lang } from "@/lib/i18n";
import { DEVNET_EVIDENCE } from "@/lib/evidence";
import type { TokenStatsPayload } from "@/app/api/token-stats/route";
import FalconRadar from "@/components/FalconRadar";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import Reveal from "@/components/Reveal";
import CosmicBackdrop from "@/components/CosmicBackdrop";

const SECTION_IDS = [
  "story",
  "radar",
  "tokenomics",
  "security",
  "roadmap",
  "community",
  "faq",
] as const;

type SectionId = (typeof SECTION_IDS)[number];

const ALLOCATION_DATA = [
  { key: "public", pct: 80, color: "#22D3EE" },
  { key: "community", pct: 10, color: "#34D399" },
  { key: "founder", pct: 5, color: "#F4C44E" },
  { key: "marketing", pct: 5, color: "#818CF8" },
] as const;

const MISSION_ICONS = [Wrench, Rocket, Users, Sparkles] as const;

function fmtUsd(val: number | null) {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val < 0.001) return `$${val.toFixed(8)}`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

function StatusBadge({
  status,
  label,
}: {
  status: "verified" | "planned" | "pending" | "unavailable";
  label: string;
}) {
  const cls =
    status === "verified"
      ? "badge-verified"
      : status === "planned"
        ? "badge-planned"
        : status === "pending"
          ? "badge-pending"
          : "badge-unavailable";
  return <span className={`status-badge ${cls}`}>{label}</span>;
}

const RUNTIME_STATUS_BADGE: Record<
  string,
  {
    kind: "verified" | "planned" | "pending" | "unavailable";
    en: string;
    ar: string;
    zh: string;
    es: string;
    ru: string;
  }
> = {
  pending: {
    kind: "pending",
    en: "Pending",
    ar: "قيد الانتظار",
    zh: "待定",
    es: "Pendiente",
    ru: "Ожидает",
  },
  revoked: {
    kind: "verified",
    en: "Revoked (Verified)",
    ar: "ملغاة (موثّق)",
    zh: "已撤销（已验证）",
    es: "Revocada (Verificada)",
    ru: "Отозвано (Проверено)",
  },
  locked: {
    kind: "verified",
    en: "Locked (Verified)",
    ar: "مقفلة (موثّق)",
    zh: "已锁定（已验证）",
    es: "Bloqueada (Verificada)",
    ru: "Заблокировано (Проверено)",
  },
  active: {
    kind: "pending",
    en: "Active",
    ar: "نشطة",
    zh: "活跃",
    es: "Activa",
    ru: "Активно",
  },
  mutable: {
    kind: "pending",
    en: "Mutable",
    ar: "قابلة للتعديل",
    zh: "可变",
    es: "Mutable",
    ru: "Изменяемые",
  },
  platform_managed: {
    kind: "planned",
    en: "Platform Managed",
    ar: "مُدارة بالمنصة",
    zh: "平台托管",
    es: "Gestionado por plataforma",
    ru: "Управляется платформой",
  },
  unknown: {
    kind: "unavailable",
    en: "Unavailable",
    ar: "غير متاح",
    zh: "不可用",
    es: "No disponible",
    ru: "Недоступно",
  },
};

export default function FalqoSite() {
  const [lang, setLang] = useState<Lang>("en");
  const [stats, setStats] = useState<TokenStatsPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>("story");
  const [scrollPct, setScrollPct] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const t = content[lang];

  // Hydrate saved language preference without breaking SSR
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("falqo-lang");
      if (isValidLang(saved)) {
        setLang(saved);
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  // Sync <html lang dir> and persist
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    try {
      window.localStorage.setItem("falqo-lang", lang);
    } catch {
      // Ignore storage failures
    }
  }, [lang, t.dir]);

  // Measure real sticky header height and sync CSS variable for scroll-margin-top / scroll-padding-top
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const updateHeight = () => {
      const h = Math.ceil(header.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty("--header-height", `${h}px`);
      }
    };

    updateHeight();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateHeight) : null;
    ro?.observe(header);
    window.addEventListener("resize", updateHeight, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, []);

  // Accurate Scroll-Spy respecting real header height & bottom of page
  useEffect(() => {
    const handleScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      setScrollPct(total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0);

      const headerHeight = headerRef.current?.getBoundingClientRect().height ?? 68;
      const anchor = window.scrollY + headerHeight + 56;

      // If near the very bottom, activate FAQ
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 48) {
        setActiveSection("faq");
        return;
      }

      let current: SectionId = SECTION_IDS[0];
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (top <= anchor) {
            current = id;
          }
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  // Ensure direct Hash URL navigation lands accurately below the measured header
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (!hash) return;
    const timer = window.setTimeout(() => {
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: "auto", block: "start" });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, []);

  // Language switch that preserves the user's current section cleanly
  const handleSelectLang = useCallback(
    (next: Lang) => {
      const currentId = activeSection;
      const wasAtTop = window.scrollY < 160;
      setLang(next);

      if (!wasAtTop) {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            const target = document.getElementById(currentId);
            if (target) {
              target.scrollIntoView({ behavior: "auto", block: "start" });
            }
          });
        });
      }
    },
    [activeSection]
  );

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
  const plannedWord = t5(lang, {
    en: "(Planned)",
    ar: "(مخطط)",
    zh: "(计划中)",
    es: "(Planificado)",
    ru: "(План)",
  });
  const supplyDisplay = stats?.totalSupply
    ? stats.totalSupply.replace("(Planned)", plannedWord)
    : `1,000,000,000 ${plannedWord}`;

  function handleCopy() {
    if (!mintAddress) return;
    navigator.clipboard?.writeText(mintAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const navItems: Array<[SectionId, string]> = [
    ["story", t.nav.story],
    ["radar", t.nav.radar],
    ["tokenomics", t.nav.tokenomics],
    ["security", t.nav.security],
    ["roadmap", t.nav.roadmap],
  ];

  return (
    <div
      dir={t.dir}
      className="cosmic-grid relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      <CosmicBackdrop />

      {/* Sticky Header with Measured Height & Scroll-Spy */}
      <header
        ref={headerRef}
        className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b16]/90 backdrop-blur-md"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="#" className="flex shrink-0 items-center gap-2.5 font-bold tracking-tight">
            <img
              src="/branding/logo.webp"
              alt="FALQO logo"
              width={36}
              height={36}
              className="h-9 w-9 rounded-full border border-[#f4c44e]/50 object-cover"
            />
            <span className="font-display text-lg text-white">FALQO</span>
            <bdi
              dir="ltr"
              className="font-mono-num rounded bg-[#f4c44e]/15 px-1.5 py-0.5 text-xs font-semibold text-[#f4c44e]"
            >
              $FALQ
            </bdi>
          </a>

          <nav
            aria-label={t5(lang, {
              en: "Primary navigation",
              ar: "التنقل الرئيسي",
              zh: "主导航",
              es: "Navegación principal",
              ru: "Основная навигация",
            })}
            className="hidden items-center gap-1 text-slate-200 md:flex"
          >
            {navItems.map(([id, label]) => {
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

          <div className="flex items-center gap-2">
            <LanguageSwitcher
              lang={lang}
              onChange={handleSelectLang}
              ariaLabel={t.nav.switchLabel}
            />

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
              aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-600/80 bg-[#131e35] text-slate-100 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav"
            aria-label={t5(lang, {
              en: "Mobile navigation",
              ar: "قائمة الهاتف",
              zh: "移动端导航",
              es: "Navegación móvil",
              ru: "Мобильная навигация",
            })}
            className="border-t border-slate-800 bg-[#0a1122] px-4 py-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navItems.map(([id, label]) => (
                <a
                  key={id}
                  href={`#${id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                    activeSection === id
                      ? "bg-cyan-500/15 text-cyan-300"
                      : "text-slate-200 hover:bg-slate-800/70"
                  }`}
                >
                  {label}
                </a>
              ))}
              <a
                href="#community"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/70"
              >
                {t.nav.community}
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/70"
              >
                {t.nav.faq}
              </a>
              <Link
                href="/radar"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400/15 px-3 py-2.5 text-sm font-semibold text-cyan-200 ring-1 ring-cyan-400/35"
              >
                <Radar className="h-4 w-4" />
                {t.radar.openFullPage}
              </Link>
            </div>
          </nav>
        )}

        <div className="h-[2px] w-full bg-slate-900/90">
          <div
            className="h-full bg-gradient-to-r from-[#f4c44e] via-[#22d3ee] to-[#818cf8] transition-[width] duration-100 ease-out"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      </header>

      <main id="main-content" className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        {/* 1. HERO — Seamless Transparent Floating Space Falcon */}
        <section className="relative grid items-center gap-10 py-12 md:grid-cols-12 md:py-20">
          <div className="animate-fade-up space-y-6 md:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#f4c44e]/40 bg-[#f4c44e]/10 px-3.5 py-1 text-xs font-semibold text-[#f4c44e]">
              <span
                className={`h-2 w-2 rounded-full ${
                  isLive ? "bg-emerald-400" : "bg-[#f4c44e]"
                }`}
              />
              {isLive ? t.statusLive : t.statusBadge}
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-wrap items-baseline gap-3">
                <span
                  dir="ltr"
                  className="font-display bg-gradient-to-r from-white via-[#f4c44e] to-[#22d3ee] bg-clip-text text-5xl font-extrabold tracking-tight text-transparent sm:text-7xl"
                >
                  FALQO
                </span>
                <bdi
                  dir="ltr"
                  className="font-mono-num rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 text-sm font-bold text-cyan-300"
                >
                  $FALQ
                </bdi>
              </div>
              <h1 className="font-display text-2xl font-bold text-white sm:text-4xl">
                {t.heroTitle}
              </h1>
            </div>

            <p className="max-w-xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {t.heroSubtitle}
            </p>

            {/* Primary CTA: Try FALQO Radar */}
            <div className="flex flex-wrap items-center gap-3">
              <a href="#radar" className="btn-primary btn-sheen">
                <Radar className="h-4 w-4" />
                {t.ctaRadarPrimary}
              </a>

              {isLive && stats?.dexUrl ? (
                <a
                  href={stats.dexUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary"
                >
                  {t.ctaBuyLive}
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <a href="#security" className="btn-secondary">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  {t.ctaSecuritySecondary}
                </a>
              )}
            </div>

            {/* Clean Secondary Pre-Launch Notice (replaces giant disabled Buy button) */}
            {!isLive && (
              <div className="card-surface flex max-w-xl items-start gap-3 rounded-xl border-amber-400/30 bg-amber-500/5 p-3.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#f4c44e]" />
                <div className="space-y-0.5 text-xs">
                  <div className="font-semibold text-[#f4c44e]">
                    {t.preLaunchNoticeTitle}
                  </div>
                  <p className="leading-relaxed text-[var(--text-secondary)]">
                    {t.preLaunchNoticeBody}
                  </p>
                </div>
              </div>
            )}

            {/* Official Mainnet Mint Address */}
            <div className="card-surface max-w-xl rounded-xl p-4">
              <div className="mb-1 text-xs font-medium text-[var(--text-muted)]">
                {t.mintLabel}
              </div>
              {mintAddress ? (
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono-num truncate text-xs text-cyan-300 sm:text-sm">
                    {mintAddress}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="btn-secondary shrink-0 px-2.5 py-1 text-xs"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? t.copied : t.copy}
                  </button>
                </div>
              ) : (
                <p className="text-sm font-medium text-amber-300">{t.mintPending}</p>
              )}
            </div>
          </div>

              {/* Transparent Floating Cosmic Mascot Scene (No circular frame!) */}
          <div className="animate-fade-up-delay relative flex items-center justify-center md:col-span-5">
            <div className="relative flex h-[280px] w-[280px] max-w-full items-center justify-center sm:h-[360px] sm:w-[360px] md:h-[290px] md:w-[290px] lg:h-[380px] lg:w-[380px] xl:h-[420px] xl:w-[420px]">
              {/* Subtle Deep-Space Orbital Rings */}
              <div
                aria-hidden="true"
                className="animate-spin-slow pointer-events-none absolute inset-4 rounded-full border border-dashed border-cyan-400/25"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-12 rounded-full border border-indigo-400/20"
              />
              {/* Soft Atmospheric Rim Glow */}
              <div
                aria-hidden="true"
                className="animate-glow-pulse pointer-events-none absolute inset-14 rounded-full bg-gradient-to-tr from-[#f4c44e]/25 via-cyan-400/18 to-indigo-400/15 blur-3xl"
              />
              {/* Orbiting Planets */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-8 end-10 h-3 w-3 rounded-full bg-[#f4c44e] shadow-lg shadow-[#f4c44e]/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-12 start-8 h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 start-2 h-2 w-2 rounded-full bg-indigo-400 shadow-lg shadow-indigo-400/60"
              />

              {/* Transparent Cutout Mascot */}
              <img
                src="/branding/mascot-cutout.webp"
                alt={t5(lang, {
                  en: "FALQO Space Falcon Mascot",
                  ar: "شخصية صقر الفضاء FALQO",
                  zh: "FALQO 太空猎鹰吉祥物",
                  es: "Mascota halcón espacial FALQO",
                  ru: "Маскот космического сокола FALQO",
                })}
                width={639}
                height={720}
                fetchPriority="high"
                className="animate-falcon-float relative z-10 h-[255px] w-auto select-none object-contain drop-shadow-[0_18px_36px_rgba(34,211,238,0.22)] sm:h-[330px] md:h-[265px] lg:h-[350px] xl:h-[395px]"
              />
            </div>
          </div>
        </section>

        {/* 2. STORY — Editorial Split Layout */}
        <section id="story" className="border-t border-slate-800/80 py-14 sm:py-16">
          <Reveal>
            <div className="grid items-center gap-8 md:grid-cols-12">
              <div className="space-y-3 md:col-span-5">
                <div className="eyebrow text-xs font-semibold uppercase tracking-widest text-[#f4c44e]">
                  {t.story.eyebrow}
                </div>
                <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                  {t.story.title}
                </h2>
                <p className="text-sm font-medium text-cyan-300">{t.story.tagline}</p>
              </div>
              <div className="space-y-4 border-cyan-400/40 md:col-span-7 md:border-s-2 md:ps-8">
                <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                  {t.story.p1}
                </p>
                <p className="text-base leading-relaxed text-[var(--text-muted)]">
                  {t.story.p2}
                </p>
              </div>
            </div>
          </Reveal>
        </section>

        {/* 3. FALQO RADAR — Compact Command Center on Home */}
        <div className="my-4 rounded-3xl border border-cyan-400/30 bg-gradient-to-b from-[#0d1930]/85 to-[#070b16]/90 px-4 sm:px-8">
          <Reveal>
            <FalconRadar lang={lang} mode="compact" />
          </Reveal>
        </div>

        {/* 4. TOKENOMICS — Separated Devnet Test Model vs Mainnet Launch Plan */}
        <section id="tokenomics" className="border-t border-slate-800/80 py-14 sm:py-16">
          <Reveal>
            <div className="eyebrow mb-2 text-xs font-semibold uppercase tracking-widest text-indigo-300">
              {t.tokenomics.eyebrow}
            </div>
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              {t.tokenomics.title}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
              {t.tokenomics.subtitle}
            </p>
          </Reveal>

          {/* Donut Chart + Model Separation */}
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Donut Card with Centered Total Supply */}
            <Reveal className="lg:col-span-6">
              <div className="card-surface card-hover flex h-full flex-col justify-between gap-5 rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-white">
                    {t.tokenomics.devnetCardTitle}
                  </h3>
                  <StatusBadge status="verified" label={t.tokenomics.devnetCardBadge} />
                </div>

                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <div className="relative h-40 w-40 shrink-0">
                    <svg
                      viewBox="0 0 120 120"
                      className="h-full w-full -rotate-90"
                      role="img"
                      aria-label={t.tokenomics.devnetCardTitle}
                    >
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
                              strokeWidth="13"
                              strokeDasharray={`${dash} ${c - dash}`}
                              strokeDashoffset={-offset}
                            />
                          );
                          offset += dash;
                          return el;
                        });
                      })()}
                      <circle cx="60" cy="60" r="35" fill="#070b16" />
                    </svg>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-mono-num text-xl font-extrabold text-white">1B</span>
                      <bdi dir="ltr" className="font-mono-num text-[11px] font-semibold text-cyan-300">
                        $FALQ
                      </bdi>
                      <span className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                        {t.tokenomics.chartCenterSub}
                      </span>
                    </div>
                  </div>

                  <div className="w-full space-y-3">
                    {ALLOCATION_DATA.map((seg) => (
                      <div key={seg.key} className="space-y-1">
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: seg.color }}
                            />
                            <span>{t.tokenomics.allocationLabels[seg.key]}</span>
                          </span>
                          <span className="font-mono-num shrink-0 font-bold text-white">
                            {seg.pct}%
                          </span>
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

                <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                  {t.tokenomics.devnetCardDesc}
                </p>
              </div>
            </Reveal>

            {/* Right Column: Technical Specs + Mainnet Plan Card */}
            <div className="flex flex-col gap-5 lg:col-span-6">
              <Reveal>
                <div className="card-surface rounded-2xl p-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-white">
                      {t.tokenomics.mainnetCardTitle}
                    </h3>
                    <StatusBadge status="planned" label={t.tokenomics.mainnetCardBadge} />
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {t.tokenomics.mainnetCardDesc}
                  </p>
                </div>
              </Reveal>

              <div className="grid grid-cols-2 gap-3">
                {t.tokenomics.specs.map((spec) => (
                  <Reveal key={spec.label}>
                    <div className="card-surface card-hover flex h-full flex-col justify-between gap-2 rounded-xl p-4">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs text-[var(--text-muted)]">{spec.label}</span>
                        <StatusBadge status={spec.status} label={t.badges[spec.status]} />
                      </div>
                      <div
                        className={`text-sm font-bold text-white sm:text-base ${
                          spec.isMono ? "font-mono-num" : ""
                        }`}
                      >
                        {spec.value}
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>

          {/* Separated Authority Table by Network (no ambiguous "Revoked / Planned" string!) */}
          <Reveal className="mt-6 min-w-0">
            <div className="card-surface overflow-hidden rounded-2xl">
              <div className="border-b border-slate-800/80 px-5 py-3.5">
                <h3 className="font-display text-sm font-bold text-white">
                  {t.tokenomics.authorityCompareTitle}
                </h3>
              </div>
              <div className="w-full overflow-x-auto">
                <table className="w-full table-auto text-start text-sm">
                  <thead>
                    <tr className="border-b border-slate-800/80 bg-[#0a1122]/70 text-xs text-[var(--text-muted)]">
                      <th className="px-3.5 py-3 text-start font-semibold sm:px-5">
                        {t.tokenomics.networkHeaders.parameter}
                      </th>
                      <th className="px-3.5 py-3 text-start font-semibold sm:px-5">
                        {t.tokenomics.networkHeaders.devnet}
                      </th>
                      <th className="px-3.5 py-3 text-start font-semibold sm:px-5">
                        {t.tokenomics.networkHeaders.mainnet}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {t.tokenomics.authorityRows.map((row) => (
                      <tr key={row.label} className="hover:bg-slate-800/20">
                        <td className="px-3.5 py-3.5 font-medium text-white sm:px-5">{row.label}</td>
                        <td className="px-3.5 py-3.5 sm:px-5">
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <StatusBadge
                              status={row.devnetStatus}
                              label={t.badges[row.devnetStatus]}
                            />
                            <span className="text-xs text-[var(--text-secondary)]">
                              {row.devnetText}
                            </span>
                          </div>
                        </td>
                        <td className="px-3.5 py-3.5 sm:px-5">
                          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                            <StatusBadge
                              status={row.mainnetStatus}
                              label={t.badges[row.mainnetStatus]}
                            />
                            <span className="text-xs text-[var(--text-secondary)]">
                              {row.mainnetText}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Reveal>

          <Reveal>
            <p className="mt-4 rounded-xl border border-cyan-400/25 bg-cyan-500/5 p-4 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              {t.tokenomics.note}
            </p>
          </Reveal>
        </section>

        {/* 5. SECURITY & TRANSPARENCY CENTER — Verifiable Evidence */}
        <section id="security" className="border-t border-slate-800/80 py-14 sm:py-16">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Reveal>
              <div className="eyebrow mb-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
                {t.security.eyebrow}
              </div>
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                {t.security.title}
              </h2>
            </Reveal>
            <button
              type="button"
              onClick={loadStats}
              disabled={loading}
              className="btn-secondary px-3.5 py-2 text-xs disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {t.dashboard.refresh}
            </button>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {t.security.cards.map((card, idx) => (
              <Reveal key={card.title} delay={idx * 40}>
                <div className="card-surface card-security h-full rounded-2xl p-6">
                  <div className="mb-3 inline-flex rounded-xl bg-emerald-500/10 p-2.5 ring-1 ring-emerald-400/30">
                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">{card.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {card.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>

          {/* Readiness Grid with Evidence Separation */}
          <div id="dashboard" className="mt-8 space-y-5">
            {!mintAddress ? (
              <>
                <div className="rounded-2xl border border-[#f4c44e]/35 bg-[#f4c44e]/5 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-display text-base font-bold text-[#f4c44e]">
                      <Activity className="h-5 w-5" />
                      {t.security.readinessTitle}
                    </div>
                    <StatusBadge status="pending" label={t.statusBadge} />
                  </div>
                  <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                    {t.security.readinessSubtitle}
                  </p>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {t.security.readinessItems.map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border border-slate-700/80 bg-[#070b16]/80 p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-white">{item.label}</span>
                          <StatusBadge status={item.status} label={t.badges[item.status]} />
                        </div>
                        <p className="mt-1.5 text-xs text-[var(--text-muted)]">{item.detail}</p>
                        <div
                          className={`mt-2.5 text-sm font-bold ${
                            item.status === "verified" ? "text-emerald-300" : "text-amber-300"
                          }`}
                        >
                          {item.status === "verified" ? (
                            <span className={/\d/.test(item.metric) ? "font-mono-num" : ""}>
                              {item.metric}
                            </span>
                          ) : (
                            item.metric
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Real Verifiable Devnet Transactions (Solscan) */}
                <div className="card-surface rounded-2xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-white">
                      {t.security.evidenceTitle}
                    </h3>
                    <span className="status-badge badge-verified">
                      Devnet • <span className="font-mono-num">{DEVNET_EVIDENCE.verifiedDate}</span>
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {t.security.evidenceNote}
                  </p>
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {t.security.evidenceLinks.map((ev) => (
                      <a
                        key={ev.key}
                        href={DEVNET_EVIDENCE.links[ev.key]}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-[#070b16]/75 px-3.5 py-2.5 text-xs font-medium text-slate-200 transition hover:border-emerald-400/50 hover:text-white"
                      >
                        <span className="truncate">{ev.label}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      </a>
                    ))}
                  </div>
                </div>

                {/* Honest Pre-Launch Notice & Collapsible Post-Launch Slots */}
                <div className="card-surface rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-white">
                      {t.dashboard.preLaunchTitle}
                    </h3>
                    <StatusBadge status="unavailable" label={t.badges.unavailable} />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {t.dashboard.preLaunchBody}
                  </p>

                  <details className="group mt-4 rounded-xl border border-slate-800 bg-[#070b16]/60">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-slate-200 hover:text-white">
                      <span>{t.dashboard.postLaunchToggle}</span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-cyan-400 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="grid gap-3 border-t border-slate-800/80 p-4 sm:grid-cols-2 lg:grid-cols-3">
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
                        <div
                          key={label}
                          className="rounded-lg border border-slate-800/90 bg-[#0b1224] p-3"
                        >
                          <div className="text-xs text-[var(--text-muted)]">{label}</div>
                          <div className="font-mono-num mt-1 text-sm font-bold text-slate-200">
                            {val}
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                </div>
              </>
            ) : (
              /* Post-Launch Live Dashboard (auto-activates when NEXT_PUBLIC_FALQO_MINT is set) */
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
                      <div className="text-xs text-[var(--text-muted)]">{label}</div>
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
                  ].map(([label, status]) => {
                    const meta = RUNTIME_STATUS_BADGE[status] ?? RUNTIME_STATUS_BADGE.unknown;
                    return (
                      <div
                        key={label}
                        className="card-surface flex items-center justify-between gap-2 rounded-xl p-4"
                      >
                        <span className="text-xs text-[var(--text-secondary)]">{label}</span>
                        <StatusBadge status={meta.kind} label={meta[lang]} />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {stats?.lastUpdated && (
              <p className="text-center text-xs text-[var(--text-muted)]">
                {t.dashboard.lastUpdated}:{" "}
                <span className="font-mono-num">
                  {new Date(stats.lastUpdated).toLocaleString(getLangLocale(lang))}
                </span>
              </p>
            )}
          </div>
        </section>

        {/* 6. ROADMAP — Cosmic Space Timeline (Vertical Mobile / RTL-Safe Desktop) */}
        <section id="roadmap" className="border-t border-slate-800/80 py-14 sm:py-16">
          <Reveal>
            <div className="eyebrow mb-2 text-xs font-semibold uppercase tracking-widest text-[#f4c44e]">
              {t.roadmap.eyebrow}
            </div>
            <h2 className="font-display mb-10 text-3xl font-bold text-white sm:text-4xl">
              {t.roadmap.title}
            </h2>
          </Reveal>

          <div className="relative space-y-6 before:absolute before:top-4 before:bottom-4 before:start-5 before:w-px before:bg-gradient-to-b before:from-emerald-400 before:via-cyan-400 before:to-[#f4c44e]/40 md:grid md:grid-cols-4 md:gap-5 md:space-y-0 md:before:top-5 md:before:bottom-auto md:before:start-6 md:before:end-6 md:before:h-px md:before:w-auto md:before:bg-gradient-to-r rtl:md:before:bg-gradient-to-l">
            {t.roadmap.steps.map((step, idx) => {
              const Icon = MISSION_ICONS[idx] ?? Rocket;
              const isDone = step.state === "done";
              const isActive = step.state === "active";
              return (
                <Reveal
                  key={step.phase}
                  delay={idx * 40}
                  className="relative ps-14 md:ps-0 md:pt-14"
                >
                  <div
                    className={`absolute start-0 top-0 flex h-10 w-10 items-center justify-center rounded-full border-2 md:start-4 ${
                      isDone
                        ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                        : isActive
                          ? "border-cyan-400 bg-cyan-500/20 text-cyan-200 ring-4 ring-cyan-400/15"
                          : "border-[#f4c44e]/50 bg-[#131e35] text-[#f4c44e]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div
                    className={`rounded-2xl p-4 ${
                      isActive
                        ? "border border-cyan-400/40 bg-cyan-500/5"
                        : "border border-transparent"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-bold ${
                          isDone
                            ? "text-emerald-300"
                            : isActive
                              ? "text-cyan-300"
                              : "text-[#f4c44e]"
                        }`}
                      >
                        {step.phase}
                      </span>
                      {isActive && (
                        <span className="status-badge badge-planned">{t.roadmap.currentBadge}</span>
                      )}
                    </div>
                    <h3 className="font-display mt-1 text-lg font-bold text-white">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {step.desc}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* 7. COMMUNITY HUB — Honest Coming Soon */}
        <section id="community" className="border-t border-slate-800/80 py-14 sm:py-16">
          <Reveal>
            <div className="overflow-hidden rounded-3xl border border-indigo-400/30 bg-gradient-to-r from-[#131e35] via-[#171b36] to-[#0d2233] p-7 text-center sm:p-12">
              <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-400/40 bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-200">
                <Users className="h-3.5 w-3.5" />
                {t.community.badge}
              </div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-4xl">
                {t.community.title}
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                {t.community.body}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-xl border border-slate-600/80 bg-[#070b16]/80 px-5 py-2.5 text-sm font-medium text-slate-200">
                  <span aria-hidden="true" className="font-bold text-white">𝕏</span>
                  <span>Twitter / X</span>
                  <span className="status-badge badge-pending">{t.community.comingSoon}</span>
                </span>
                <span className="inline-flex items-center gap-2 rounded-xl border border-slate-600/80 bg-[#070b16]/80 px-5 py-2.5 text-sm font-medium text-slate-200">
                  <MessageCircle className="h-4 w-4 text-cyan-400" />
                  <span>Telegram</span>
                  <span className="status-badge badge-pending">{t.community.comingSoon}</span>
                </span>
              </div>
              <p className="mt-4 text-xs text-[var(--text-muted)]">{t.community.noFakeNote}</p>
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
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />
                    {item.q}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-open:rotate-180" />
                </summary>
                <p className="border-t border-slate-800/80 px-5 py-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section
          id="risk"
          className="mb-14 rounded-2xl border border-[#f4c44e]/35 bg-[#f4c44e]/10 p-6"
        >
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#f4c44e]">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            {t.risk.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">{t.risk.text}</p>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-800/80 bg-[#070b16]/95 py-10 text-center text-xs text-[var(--text-secondary)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4">
          <nav
            aria-label={t5(lang, {
              en: "Footer navigation",
              ar: "روابط التذييل",
              zh: "页脚导航",
              es: "Navegación del pie de página",
              ru: "Навигация в подвале",
            })}
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
          >
            <a href="#story" className="hover:text-white">{t.nav.story}</a>
            <Link href="/radar" className="text-cyan-300 hover:text-cyan-200">
              {t.nav.radar}
            </Link>
            <Link href="/discover" className="text-cyan-300 hover:text-cyan-200">
              {t5(lang, { en: "Discover", ar: "اكتشف", zh: "发现", es: "Descubrir", ru: "Обзор" })}
            </Link>
            <Link href="/compare" className="text-cyan-300 hover:text-cyan-200">
              {t5(lang, { en: "Compare", ar: "مقارنة", zh: "对比", es: "Comparar", ru: "Сравнение" })}
            </Link>
            <Link href="/watchlists" className="text-cyan-300 hover:text-cyan-200">
              {t5(lang, { en: "Watchlists", ar: "المراقبة", zh: "自选", es: "Seguimiento", ru: "Избранное" })}
            </Link>
            <Link href="/status" className="hover:text-white">
              {t5(lang, { en: "Status", ar: "حالة النظام", zh: "系统状态", es: "Estado", ru: "Статус" })}
            </Link>
            <Link href="/methodology" className="hover:text-white">
              {t5(lang, { en: "Methodology", ar: "منهجية المخاطر", zh: "风险方法论", es: "Metodología", ru: "Методология" })}
            </Link>
            <Link href="/sources" className="hover:text-white">
              {t5(lang, { en: "Sources", ar: "المصادر", zh: "数据来源", es: "Fuentes", ru: "Источники" })}
            </Link>
            <a href="#tokenomics" className="hover:text-white">{t.nav.tokenomics}</a>
            <a href="#security" className="hover:text-white">{t.nav.security}</a>
            <a href="#roadmap" className="hover:text-white">{t.nav.roadmap}</a>
            <a href="#community" className="hover:text-white">{t.nav.community}</a>
            <a href="#faq" className="hover:text-white">{t.nav.faq}</a>
            <a href="#risk" className="hover:text-[#f4c44e]">{t.nav.risk}</a>
          </nav>
          <div className="space-y-1 text-[var(--text-muted)]">
            <p>{t.footer.tagline}</p>
            <p>{t.footer.disclaimer}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
