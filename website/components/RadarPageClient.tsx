"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Radar } from "lucide-react";
import { content, t5 } from "@/lib/i18n";
import CosmicBackdrop from "@/components/CosmicBackdrop";
import FalconRadar from "@/components/FalconRadar";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useRadarLang } from "@/components/RadarShell";

export default function RadarPageClient() {
  const [lang, setLang] = useRadarLang();
  const t = content[lang];
  const BackIcon = lang === "ar" ? ArrowRight : ArrowLeft;

  const navLabels = {
    discover: t5(lang, { en: "Discover", ar: "اكتشف", zh: "发现", es: "Descubrir", ru: "Обзор" }),
    discoverFull: t5(lang, { en: "Discover", ar: "اكتشاف العملات", zh: "发现代币", es: "Descubrir", ru: "Обзор токенов" }),
    compare: t5(lang, { en: "Compare", ar: "مقارنة", zh: "对比", es: "Comparar", ru: "Сравнение" }),
    watchlists: t5(lang, { en: "Watchlists", ar: "المراقبة", zh: "自选", es: "Seguimiento", ru: "Избранное" }),
    alerts: t5(lang, { en: "Alerts", ar: "التنبيهات", zh: "提醒", es: "Alertas", ru: "Оповещения" }),
    status: t5(lang, { en: "Status", ar: "الحالة", zh: "状态", es: "Estado", ru: "Статус" }),
    statusFull: t5(lang, { en: "Status", ar: "حالة النظام", zh: "系统状态", es: "Estado", ru: "Статус системы" }),
    methodology: t5(lang, { en: "Methodology", ar: "المنهجية", zh: "方法论", es: "Metodología", ru: "Методология" }),
    sources: t5(lang, { en: "Sources", ar: "المصادر", zh: "数据来源", es: "Fuentes", ru: "Источники" }),
  };

  return (
    <div
      dir={t.dir}
      className="cosmic-grid relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      <a href="#radar-main" className="skip-link">
        {t.skipToContent}
      </a>

      <CosmicBackdrop />

      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 font-bold tracking-tight text-white"
            >
              <img
                src="/branding/logo.webp"
                alt="FALQO logo"
                width={34}
                height={34}
                className="h-8 w-8 rounded-full border border-[#f4c44e]/50 object-cover"
              />
              <span className="font-display text-base">FALQO</span>
            </Link>
            <span className="text-slate-600" aria-hidden="true">/</span>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-300">
              <Radar className="h-4 w-4" />
              {t.nav.radar}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/discover"
              className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800/80 hover:text-white md:inline-flex"
            >
              {navLabels.discover}
            </Link>
            <Link
              href="/compare"
              className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800/80 hover:text-white md:inline-flex"
            >
              {navLabels.compare}
            </Link>
            <Link
              href="/watchlists"
              className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800/80 hover:text-white md:inline-flex"
            >
              {navLabels.watchlists}
            </Link>
            <Link
              href="/status"
              className="hidden rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800/80 hover:text-white lg:inline-flex"
            >
              {navLabels.status}
            </Link>
            <Link href="/" className="btn-secondary hidden px-3 py-1.5 text-xs sm:inline-flex">
              <BackIcon className="h-3.5 w-3.5" />
              {t.radar.backToSite}
            </Link>
            <LanguageSwitcher
              lang={lang}
              onChange={setLang}
              ariaLabel={t.nav.switchLabel}
            />
          </div>
        </div>
      </header>

      <main id="radar-main" className="relative z-10 mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
        <div className="mb-2 sm:hidden">
          <Link href="/" className="btn-secondary px-3 py-1.5 text-xs">
            <BackIcon className="h-3.5 w-3.5" />
            {t.radar.backToSite}
          </Link>
        </div>

        <FalconRadar lang={lang} mode="full" />
      </main>

      <footer className="relative z-10 border-t border-slate-800/80 bg-[#070b16]/95 py-8 text-center text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 px-4">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[var(--text-secondary)]">
            <Link href="/" className="hover:text-white">{t.nav.home}</Link>
            <Link href="/discover" className="text-cyan-300 hover:text-cyan-200">{navLabels.discoverFull}</Link>
            <Link href="/compare" className="text-cyan-300 hover:text-cyan-200">{navLabels.compare}</Link>
            <Link href="/watchlists" className="text-cyan-300 hover:text-cyan-200">{navLabels.watchlists}</Link>
            <Link href="/alerts" className="text-cyan-300 hover:text-cyan-200">{navLabels.alerts}</Link>
            <Link href="/status" className="hover:text-white">{navLabels.statusFull}</Link>
            <Link href="/methodology" className="hover:text-white">{navLabels.methodology}</Link>
            <Link href="/sources" className="hover:text-white">{navLabels.sources}</Link>
          </div>
          <p>{t.footer.tagline}</p>
        </div>
      </footer>
    </div>
  );
}
