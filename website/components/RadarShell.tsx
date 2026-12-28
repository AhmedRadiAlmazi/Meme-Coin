"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Bell,
  Compass,
  Database,
  GitCompareArrows,
  Menu,
  Radar,
  ShieldCheck,
  Star,
  Wallet,
  X,
} from "lucide-react";
import CosmicBackdrop from "@/components/CosmicBackdrop";
import GlobalTokenSearch from "@/components/GlobalTokenSearch";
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
  const pathname = usePathname() || "";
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
    { href: "/radar", label: l.nav.radar, Icon: Radar },
    { href: "/discover", label: l.nav.discover, Icon: Compass },
    { href: "/compare", label: l.nav.compare, Icon: GitCompareArrows },
    { href: "/wallet", label: l.nav.wallets, Icon: Wallet },
    { href: "/watchlists", label: l.nav.watchlists, Icon: Star },
    { href: "/alerts", label: l.nav.alerts, Icon: Bell },
    { href: "/status", label: l.nav.status, Icon: Activity },
  ];

  const metaItems = [
    { href: "/methodology", label: l.nav.methodology, Icon: ShieldCheck },
    { href: "/sources", label: l.nav.sources, Icon: Database },
  ];

  const isActive = (href: string) =>
    pathname === href || (href !== "/radar" && pathname.startsWith(`${href}/`));

  return (
    <div
      dir={dir}
      className="cosmic-grid relative min-h-screen bg-[#080D19] text-[var(--text-primary)]"
    >
      <a href="#radar-shell-main" className="skip-link">
        {l.skip}
      </a>

      <CosmicBackdrop />

      <div className="relative z-10 flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col border-e border-slate-800/80 bg-[#070b16]/95 px-3 py-4 lg:flex">
          <Link
            href="/radar"
            className="mb-5 flex items-center gap-2.5 px-2 font-bold tracking-tight text-white"
          >
            <img
              src="/branding/logo.webp"
              alt="FALQO Radar logo"
              width={32}
              height={32}
              className="h-8 w-8 rounded-full border border-[#f4c44e]/50 object-cover"
            />
            <div className="min-w-0">
              <div className="font-display truncate text-sm font-bold">{l.brand}</div>
              <div className="truncate text-[10px] font-normal text-slate-400">
                {t5(lang, {
                  en: "Crypto Intelligence",
                  ar: "تحليل العملات والبيانات",
                  zh: "链上情报平台",
                  es: "Inteligencia Cripto",
                  ru: "Крипто-аналитика",
                })}
              </div>
            </div>
          </Link>

          <nav aria-label="Radar Sidebar" className="flex-1 space-y-1">
            {navItems.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-400/30"
                      : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-cyan-300" : "text-slate-400"}`} />
                  <span className="truncate">{label}</span>
                </Link>
              );
            })}

            <div className="my-3 border-t border-slate-800/80" />

            {metaItems.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                    active
                      ? "bg-slate-800 text-white"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </Link>
              );
            })}
          </nav>

          <Link
            href="/"
            className="mt-4 flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0d1526] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-[#f4c44e]/40 hover:text-[#f4c44e]"
          >
            <ArrowLeft className={`h-3.5 w-3.5 shrink-0 ${dir === "rtl" ? "rotate-180" : ""}`} />
            <span className="truncate">
              {t5(lang, {
                en: "FALQO Coin Site",
                ar: "موقع مشروع FALQO",
                zh: "FALQO 主站",
                es: "Sitio de FALQO",
                ru: "Сайт FALQO",
              })}
            </span>
          </Link>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070b16]/92 backdrop-blur-md">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
              <div className="flex min-w-0 items-center gap-2 lg:hidden">
                <Link
                  href="/radar"
                  className="flex shrink-0 items-center gap-2 font-bold text-white"
                >
                  <img
                    src="/branding/logo.webp"
                    alt="FALQO Radar logo"
                    width={28}
                    height={28}
                    className="h-7 w-7 rounded-full border border-[#f4c44e]/50 object-cover"
                  />
                  <span className="font-display text-sm">{l.brand}</span>
                </Link>
              </div>

              {/* Global Search Bar across ALL Radar pages */}
              <div className="hidden min-w-0 flex-1 sm:block sm:max-w-md">
                <GlobalTokenSearch lang={lang} />
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {sectionTitle && (
                  <bdi
                    dir={sectionTitle.startsWith("$") ? "ltr" : "auto"}
                    className="hidden truncate text-xs font-semibold text-cyan-300 xl:inline"
                  >
                    {sectionTitle}
                  </bdi>
                )}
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
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-[#131e35] text-slate-100 transition hover:border-cyan-400/60 lg:hidden"
                >
                  {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Mobile search row */}
            <div className="border-t border-slate-800/60 px-4 py-2 sm:hidden">
              <GlobalTokenSearch lang={lang} />
            </div>

            {mobileOpen && (
              <nav
                aria-label="Mobile"
                className="border-t border-slate-800/80 bg-[#070b16]/98 px-4 py-3 lg:hidden"
              >
                <div className="grid grid-cols-2 gap-2">
                  {navItems.map(({ href, label, Icon }) => {
                    const active = isActive(href);
                    return (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium ${
                          active
                            ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
                            : "border-slate-800 bg-[#0f172e] text-slate-100 hover:border-cyan-400/50"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 text-cyan-400" />
                        {label}
                      </Link>
                    );
                  })}
                  <Link
                    href="/"
                    onClick={() => setMobileOpen(false)}
                    className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#0d1526] px-3 py-2 text-xs font-medium text-[#f4c44e]"
                  >
                    {l.nav.home} — FALQO Coin
                  </Link>
                </div>
              </nav>
            )}
          </header>

          <main
            id="radar-shell-main"
            className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6"
          >
            {children}
          </main>

          <footer className="border-t border-slate-800/80 bg-[#070b16]/95 py-8 text-center text-xs text-[var(--text-muted)]">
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
      </div>
    </div>
  );
}
