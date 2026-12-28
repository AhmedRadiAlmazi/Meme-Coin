"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, Radar, X } from "lucide-react";
import CosmicBackdrop from "@/components/CosmicBackdrop";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getLangDir, isValidLang, t5, type Lang } from "@/lib/i18n";

export function useRadarLang(): [Lang, (next: Lang) => void] {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("falqo-lang");
      if (isValidLang(saved)) setLang(saved);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = getLangDir(lang);
    try {
      window.localStorage.setItem("falqo-lang", lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  return [lang, setLang];
}

export default function RadarShell({
  lang,
  onChangeLang,
  sectionTitle,
  children,
}: {
  lang: Lang;
  onChangeLang: (next: Lang) => void;
  sectionTitle?: string;
  children: ReactNode;
}) {
  const dir = getLangDir(lang);
  const [mobileOpen, setMobileOpen] = useState(false);

  const l = {
    skip: t5(lang, {
      en: "Skip to content",
      ar: "تخطي إلى المحتوى",
      zh: "跳转到内容",
      es: "Saltar al contenido",
      ru: "Перейти к содержимому",
    }),
    brand: t5(lang, {
      en: "FALQO Radar",
      ar: "عين الصقر",
      zh: "FALQO 雷达",
      es: "FALQO Radar",
      ru: "FALQO Radar",
    }),
    nav: {
      home: t5(lang, { en: "Home", ar: "الرئيسية", zh: "首页", es: "Inicio", ru: "Главная" }),
      radar: t5(lang, { en: "Radar", ar: "الرادار", zh: "雷达", es: "Radar", ru: "Радар" }),
      discover: t5(lang, { en: "Discover", ar: "اكتشف", zh: "发现", es: "Descubrir", ru: "Обзор" }),
      compare: t5(lang, { en: "Compare", ar: "مقارنة", zh: "对比", es: "Comparar", ru: "Сравнение" }),
      wallets: t5(lang, { en: "Wallets", ar: "المحافظ", zh: "钱包", es: "Wallets", ru: "Кошельки" }),
      watchlists: t5(lang, { en: "Watchlists", ar: "المراقبة", zh: "自选", es: "Seguimiento", ru: "Избранное" }),
      alerts: t5(lang, { en: "Alerts", ar: "التنبيهات", zh: "提醒", es: "Alertas", ru: "Оповещения" }),
      status: t5(lang, { en: "Status", ar: "الحالة", zh: "状态", es: "Estado", ru: "Статус" }),
      systemStatus: t5(lang, { en: "Status", ar: "حالة النظام", zh: "系统状态", es: "Estado del sistema", ru: "Статус системы" }),
      methodology: t5(lang, { en: "Risk Methodology", ar: "منهجية المخاطر", zh: "风险方法论", es: "Metodología", ru: "Методология" }),
      sources: t5(lang, { en: "Data Sources", ar: "مصادر البيانات", zh: "数据来源", es: "Fuentes de datos", ru: "Источники данных" }),
      about: t5(lang, { en: "About", ar: "عن المنصة", zh: "关于", es: "Acerca de", ru: "О платформе" }),
      privacy: t5(lang, { en: "Privacy", ar: "الخصوصية", zh: "隐私", es: "Privacidad", ru: "Конфиденциальность" }),
      terms: t5(lang, { en: "Terms", ar: "الشروط", zh: "条款", es: "Términos", ru: "Условия" }),
      selectLang: t5(lang, { en: "Select language", ar: "اختر اللغة", zh: "选择语言", es: "Seleccionar idioma", ru: "Выбрать язык" }),
      toggleMenu: t5(lang, { en: "Toggle navigation menu", ar: "فتح أو إغلاق القائمة", zh: "切换导航菜单", es: "Abrir menú de navegación", ru: "Открыть меню навигации" }),
    },
    footerNote: t5(lang, {
      en: "FALQO Radar — Read-only blockchain intelligence. No wallet connection required. Informational only, not financial advice.",
      ar: "FALQO Radar — منصة تحليل بيانات بلوكشين للقراءة فقط. لا نطلب ربط المحفظة ولا نقدم توصيات استثمارية.",
      zh: "FALQO Radar — 只读区块链情报平台。无需连接钱包。仅供参考，不构成投资建议。",
      es: "FALQO Radar — Inteligencia blockchain de solo lectura. Sin conectar wallet. Solo informativo, no es asesoramiento financiero.",
      ru: "FALQO Radar — аналитика блокчейна только для чтения. Без подключения кошелька. Только для информации, не финансовый совет.",
    }),
  };

  const navItems = [
    { href: "/radar", label: l.nav.radar, icon: true },
    { href: "/discover", label: l.nav.discover },
    { href: "/compare", label: l.nav.compare },
    { href: "/wallet", label: l.nav.wallets },
    { href: "/watchlists", label: l.nav.watchlists },
    { href: "/alerts", label: l.nav.alerts },
    { href: "/status", label: l.nav.status },
  ];

  return (
    <div
      dir={dir}
      className="cosmic-grid relative min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      <a href="#radar-shell-main" className="skip-link">
        {l.skip}
      </a>

      <CosmicBackdrop />

      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b16]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              href="/radar"
              className="flex shrink-0 items-center gap-2 font-bold tracking-tight text-white"
            >
              <img
                src="/branding/logo.webp"
                alt="FALQO Radar logo"
                width={32}
                height={32}
                className="h-8 w-8 rounded-full border border-[#f4c44e]/50 object-cover"
              />
              <span className="font-display text-sm sm:text-base">{l.brand}</span>
            </Link>
            {sectionTitle && (
              <>
                <span className="hidden text-slate-600 sm:inline" aria-hidden="true">/</span>
                <span className="hidden truncate text-xs font-semibold text-cyan-300 sm:inline sm:text-sm">
                  {sectionTitle}
                </span>
              </>
            )}
          </div>

          <nav className="flex items-center gap-1 sm:gap-1.5" aria-label="Primary">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hidden items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800/80 hover:text-white md:inline-flex"
              >
                {item.icon && <Radar className="h-3.5 w-3.5 text-cyan-400" />}
                {item.label}
              </Link>
            ))}
            <LanguageSwitcher
              lang={lang}
              onChange={onChangeLang}
              ariaLabel={l.nav.selectLang}
            />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={l.nav.toggleMenu}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-[#131e35] text-slate-100 transition hover:border-cyan-400/60 md:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </nav>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile"
            className="border-t border-slate-800/80 bg-[#070b16]/98 px-4 py-3 md:hidden"
          >
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0f172e] px-3 py-2 text-xs font-medium text-slate-100 hover:border-cyan-400/50 hover:text-white"
                >
                  {item.icon && <Radar className="h-3.5 w-3.5 text-cyan-400" />}
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main
        id="radar-shell-main"
        className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6"
      >
        {children}
      </main>

      <footer className="relative z-10 border-t border-slate-800/80 bg-[#070b16]/95 py-8 text-center text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[var(--text-secondary)]">
            <Link href="/" className="hover:text-white">{l.nav.home}</Link>
            <Link href="/radar" className="hover:text-white">{l.nav.radar}</Link>
            <Link href="/discover" className="hover:text-white">{l.nav.discover}</Link>
            <Link href="/compare" className="hover:text-white">{l.nav.compare}</Link>
            <Link href="/wallet" className="hover:text-white">{l.nav.wallets}</Link>
            <Link href="/watchlists" className="hover:text-white">{l.nav.watchlists}</Link>
            <Link href="/alerts" className="hover:text-white">{l.nav.alerts}</Link>
            <Link href="/status" className="hover:text-white">{l.nav.systemStatus}</Link>
            <Link href="/methodology" className="hover:text-white">{l.nav.methodology}</Link>
            <Link href="/sources" className="hover:text-white">{l.nav.sources}</Link>
            <Link href="/about" className="hover:text-white">{l.nav.about}</Link>
            <Link href="/privacy" className="hover:text-white">{l.nav.privacy}</Link>
            <Link href="/terms" className="hover:text-white">{l.nav.terms}</Link>
          </div>
          <p className="max-w-2xl">{l.footerNote}</p>
        </div>
      </footer>
    </div>
  );
}
