"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Compass, Flame, RefreshCw, Sparkles, TrendingUp } from "lucide-react";
import RadarShell, { useRadarLang } from "@/components/RadarShell";
import { t5 } from "@/lib/i18n";
import type { DiscoveryFilter, DiscoveryTokenItem } from "@/lib/radar/discovery";
import type { ApiEnvelope } from "@/lib/radar/types";

function fmtUsd(val: number | null) {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val < 0.001) return `$${val.toFixed(8)}`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export default function DiscoverPageClient() {
  const [lang, setLang] = useRadarLang();
  const [filter, setFilter] = useState<DiscoveryFilter>("trending");
  const [minLiq, setMinLiq] = useState("");
  const [loading, setLoading] = useState(true);
  const [envelope, setEnvelope] = useState<ApiEnvelope<DiscoveryTokenItem[]> | null>(null);

  const l = {
    section: t5(lang, { en: "Discover", ar: "اكتشاف العملات", zh: "发现代币", es: "Descubrir", ru: "Обзор токенов" }),
    title: t5(lang, { en: "Token & Pair Discovery", ar: "اكتشاف العملات والأزواج", zh: "代币与交易对发现", es: "Descubrimiento de tokens y pares", ru: "Поиск токенов и пар" }),
    subtitle: t5(lang, {
      en: "Non-promotional listings sourced from GeckoTerminal public pools with edge caching.",
      ar: "ترتيب غير ترويجي مبني على بيانات GeckoTerminal العامة مع كاش لحماية الحصة المجانية.",
      zh: "来自 GeckoTerminal 公共资金池的非推广性列表，启用边缘缓存以保护免费额度。",
      es: "Listados no promocionales obtenidos de pools públicos de GeckoTerminal con caché en el borde.",
      ru: "Непромотируемые списки из публичных пулов GeckoTerminal с кэшированием.",
    }),
    refresh: t5(lang, { en: "Refresh", ar: "تحديث", zh: "刷新", es: "Actualizar", ru: "Обновить" }),
    trending: t5(lang, { en: "Trending", ar: "الرائجة", zh: "热门趋势", es: "Tendencias", ru: "В тренде" }),
    newPairs: t5(lang, { en: "New Pairs", ar: "الأزواج الجديدة", zh: "新交易对", es: "Nuevos pares", ru: "Новые пары" }),
    highVolume: t5(lang, { en: "High Volume", ar: "الأعلى حجماً", zh: "高成交量", es: "Alto volumen", ru: "Высокий объем" }),
    minLiq: t5(lang, { en: "Min liquidity ($)", ar: "أقل سيولة ($)", zh: "最低流动性 ($)", es: "Liquidez mín. ($)", ru: "Мин. ликвидность ($)" }),
    token: t5(lang, { en: "Token", ar: "العملة", zh: "代币", es: "Token", ru: "Токен" }),
    price: t5(lang, { en: "Price", ar: "السعر", zh: "价格", es: "Precio", ru: "Цена" }),
    change24h: t5(lang, { en: "24h %", ar: "تغير 24س", zh: "24小时涨跌", es: "24h %", ru: "24ч %" }),
    liquidity: t5(lang, { en: "Liquidity", ar: "السيولة", zh: "流动性", es: "Liquidez", ru: "Ликвидность" }),
    vol24h: t5(lang, { en: "24h Vol", ar: "حجم 24س", zh: "24小时成交量", es: "Vol. 24h", ru: "Объем 24ч" }),
    inspect: t5(lang, { en: "Inspect", ar: "تحليل", zh: "检测", es: "Inspeccionar", ru: "Анализ" }),
    analyze: t5(lang, { en: "Analyze", ar: "فحص", zh: "分析", es: "Analizar", ru: "Проверить" }),
    loading: t5(lang, { en: "Loading discovery data...", ar: "جارٍ جلب البيانات...", zh: "正在加载数据...", es: "Cargando datos...", ru: "Загрузка данных..." }),
    empty: t5(lang, {
      en: "No tokens available right now for the selected filter.",
      ar: "لا توجد نتائج متاحة حالياً ضمن الفلتر المختار.",
      zh: "当前筛选条件下暂无可用代币。",
      es: "No hay tokens disponibles ahora mismo para el filtro seleccionado.",
      ru: "Для выбранного фильтра сейчас нет доступных токенов.",
    }),
    disclaimer: t5(lang, {
      en: "Disclaimer: Listings are informational only, not investment advice.",
      ar: "تنويه: القوائم المعروضة ليست توصيات استثمارية، وقد تتأثر حدود البيانات بقيود الاستخدام المجاني.",
      zh: "免责声明：列表仅供参考，不构成投资建议。",
      es: "Aviso: Los listados son solo informativos, no constituyen asesoramiento de inversión.",
      ru: "Отказ от ответственности: списки носят исключительно информационный характер и не являются инвестиционным советом.",
    }),
  };

  async function load(f: DiscoveryFilter) {
    setLoading(true);
    try {
      const r = await fetch(`/api/v1/discovery?chain=solana&filter=${encodeURIComponent(f)}&limit=25`);
      const json = (await r.json()) as ApiEnvelope<DiscoveryTokenItem[]>;
      setEnvelope(json);
    } catch {
      setEnvelope(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(filter);
  }, [filter]);

  const minLiqNum = Number(minLiq) || 0;
  const rows = (envelope?.data ?? []).filter(
    (item) => minLiqNum <= 0 || (item.liquidityUsd ?? 0) >= minLiqNum
  );

  return (
    <RadarShell lang={lang} onChangeLang={setLang} sectionTitle={l.section}>
      <div className="space-y-6">
        <div className="card-surface rounded-2xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-0.5 text-xs font-semibold text-cyan-300">
                <Compass className="h-3.5 w-3.5" />
                Solana Mainnet
              </div>
              <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {l.title}
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{l.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => load(filter)}
              className="btn-secondary px-3 py-2 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              {l.refresh}
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {([
                { id: "trending", label: l.trending, Icon: Flame },
                { id: "new_pairs", label: l.newPairs, Icon: Sparkles },
                { id: "high_volume", label: l.highVolume, Icon: TrendingUp },
              ] as const).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                    filter === id
                      ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                      : "border-slate-700 bg-[#070b16] text-slate-300 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>

            <input
              type="number"
              min={0}
              value={minLiq}
              onChange={(e) => setMinLiq(e.target.value)}
              placeholder={l.minLiq}
              dir="ltr"
              className="font-mono-num w-44 rounded-lg border border-slate-700 bg-[#070b16] px-3 py-2 text-xs text-slate-100 placeholder:font-sans placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="card-surface overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-start text-xs">
              <thead className="border-b border-slate-800/80 bg-[#080d19] text-[var(--text-muted)]">
                <tr>
                  <th className="px-4 py-3 text-start">{l.token}</th>
                  <th className="px-4 py-3 text-end">{l.price}</th>
                  <th className="px-4 py-3 text-end">{l.change24h}</th>
                  <th className="px-4 py-3 text-end">{l.liquidity}</th>
                  <th className="px-4 py-3 text-end">{l.vol24h}</th>
                  <th className="px-4 py-3 text-end">{l.inspect}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loading && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                      {l.loading}
                    </td>
                  </tr>
                )}
                {!loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                      {l.empty}
                    </td>
                  </tr>
                )}
                {!loading &&
                  rows.map((item) => (
                    <tr key={item.address} className="hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">
                          {item.symbol || item.name || item.address.slice(0, 6)}
                        </div>
                        <div className="font-mono-num text-[11px] text-[var(--text-muted)]">
                          {item.address.slice(0, 6)}…{item.address.slice(-4)}
                        </div>
                      </td>
                      <td className="font-mono-num px-4 py-3 text-end text-white">
                        {fmtUsd(item.priceUsd)}
                      </td>
                      <td
                        className={`font-mono-num px-4 py-3 text-end ${
                          (item.priceChange24h ?? 0) > 0
                            ? "text-emerald-400"
                            : (item.priceChange24h ?? 0) < 0
                              ? "text-rose-400"
                              : "text-slate-400"
                        }`}
                      >
                        {item.priceChange24h != null
                          ? `${item.priceChange24h > 0 ? "+" : ""}${item.priceChange24h.toFixed(2)}%`
                          : "—"}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-end text-slate-200">
                        {fmtUsd(item.liquidityUsd)}
                      </td>
                      <td className="font-mono-num px-4 py-3 text-end text-slate-200">
                        {fmtUsd(item.volume24hUsd)}
                      </td>
                      <td className="px-4 py-3 text-end">
                        <Link
                          href={`/token/solana/${encodeURIComponent(item.address)}`}
                          className="inline-flex items-center gap-1 rounded-md border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:border-cyan-400"
                        >
                          {l.analyze}
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="text-xs text-[var(--text-muted)]">{l.disclaimer}</p>
      </div>
    </RadarShell>
  );
}
