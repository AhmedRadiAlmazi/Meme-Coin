"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Globe, Radar } from "lucide-react";
import { content, type Lang } from "@/lib/i18n";
import CosmicBackdrop from "@/components/CosmicBackdrop";
import FalconRadar from "@/components/FalconRadar";

export default function RadarPageClient() {
  const [lang, setLang] = useState<Lang>("en");
  const t = content[lang];

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("falqo-lang");
      if (saved === "ar" || saved === "en") setLang(saved);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    try {
      window.localStorage.setItem("falqo-lang", lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang, t.dir]);

  const BackIcon = lang === "ar" ? ArrowRight : ArrowLeft;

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
            <Link href="/" className="btn-secondary hidden px-3 py-1.5 text-xs sm:inline-flex">
              <BackIcon className="h-3.5 w-3.5" />
              {t.radar.backToSite}
            </Link>
            <button
              type="button"
              onClick={() => setLang((l) => (l === "en" ? "ar" : "en"))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/80 bg-[#131e35] px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/60"
            >
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              {t.nav.switchLabel}
            </button>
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
            <Link href="/#tokenomics" className="hover:text-white">{t.nav.tokenomics}</Link>
            <Link href="/#security" className="hover:text-white">{t.nav.security}</Link>
            <Link href="/#community" className="hover:text-white">{t.nav.community}</Link>
            <Link href="/#faq" className="hover:text-white">{t.nav.faq}</Link>
            <Link href="/#risk" className="hover:text-[#f4c44e]">{t.nav.risk}</Link>
          </div>
          <p>{t.footer.tagline}</p>
        </div>
      </footer>
    </div>
  );
}
