"use client";

import { useEffect, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  HistogramSeries,
  createChart,
  type Time,
} from "lightweight-charts";
import { AlertTriangle, BarChart3, Maximize2, Minimize2 } from "lucide-react";
import type { ChartPayload } from "@/lib/radar/discovery";
import type { ApiEnvelope } from "@/lib/radar/types";
import { t5, type Lang } from "@/lib/i18n";

const TIMEFRAMES = ["5m", "15m", "1h", "6h", "24h"] as const;

export default function TokenChart({
  chain,
  address,
  poolAddress,
  lang,
}: {
  chain: string;
  address: string;
  poolAddress?: string | null;
  lang: Lang;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [tf, setTf] = useState<(typeof TIMEFRAMES)[number]>("1h");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<ChartPayload | null>(null);
  const [expanded, setExpanded] = useState(false);

  const l = {
    title: t5(lang, { en: "Historical Chart (OHLCV)", ar: "الشموع التاريخية (OHLCV)", zh: "历史 K 线图 (OHLCV)", es: "Gráfico histórico (OHLCV)", ru: "Исторический график (OHLCV)" }),
    loading: t5(lang, { en: "Loading historical candles...", ar: "جارٍ تحميل الشموع...", zh: "正在加载 K 线数据...", es: "Cargando velas históricas...", ru: "Загрузка свечей..." }),
    unavailable: t5(lang, {
      en: "Historical candles are currently unavailable for this pair.",
      ar: "الشموع التاريخية غير متوفرة حالياً لهذا الزوج.",
      zh: "该交易对暂无法获取历史 K 线数据。",
      es: "Las velas históricas no están disponibles para este par.",
      ru: "Исторические свечи временно недоступны для этой пары.",
    }),
    failed: t5(lang, { en: "Failed to load chart data.", ar: "تعذر تحميل بيانات المخطط.", zh: "加载图表数据失败。", es: "Error al cargar el gráfico.", ru: "Не удалось загрузить данные графика." }),
    noFake: t5(lang, {
      en: "We never fabricate candles when upstream data is unavailable.",
      ar: "لا نرسم شموعاً وهمية عند غياب بيانات المصدر.",
      zh: "当上游数据不可用时，我们绝不伪造 K 线。",
      es: "Nunca fabricamos velas cuando no hay datos de origen.",
      ru: "Мы никогда не рисуем вымышленные свечи при отсутствии данных.",
    }),
    toggleFullscreen: t5(lang, { en: "Toggle fullscreen chart", ar: "تبديل حجم المخطط", zh: "切换图表尺寸", es: "Cambiar tamaño del gráfico", ru: "Изменить размер графика" }),
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const qs = new URLSearchParams({ tf });
    if (poolAddress) qs.set("pool", poolAddress);

    fetch(
      `/api/v1/token/${encodeURIComponent(chain)}/${encodeURIComponent(address)}/chart?${qs.toString()}`
    )
      .then((r) => r.json())
      .then((env: ApiEnvelope<ChartPayload>) => {
        if (!active) return;
        if (!env.ok || !env.data || env.data.candles.length === 0) {
          setPayload(null);
          setError(env.errors?.[0]?.message || l.unavailable);
        } else {
          setPayload(env.data);
        }
      })
      .catch(() => {
        if (active) {
          setPayload(null);
          setError(l.failed);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [chain, address, poolAddress, tf, l.unavailable, l.failed]);

  useEffect(() => {
    if (!containerRef.current || !payload || payload.candles.length === 0) return;

    const el = containerRef.current;
    const chart = createChart(el, {
      width: el.clientWidth,
      height: expanded ? 480 : 320,
      layout: {
        background: { type: ColorType.Solid, color: "#080d19" },
        textColor: "#cbd5e1",
        attributionLogo: true,
      },
      grid: {
        vertLines: { color: "rgba(148, 163, 184, 0.08)" },
        horzLines: { color: "rgba(148, 163, 184, 0.08)" },
      },
      timeScale: {
        borderColor: "rgba(148, 163, 184, 0.2)",
        timeVisible: true,
      },
      rightPriceScale: {
        borderColor: "rgba(148, 163, 184, 0.2)",
      },
    });

    const candles = chart.addSeries(CandlestickSeries, {
      upColor: "#34d399",
      downColor: "#f87171",
      borderVisible: false,
      wickUpColor: "#34d399",
      wickDownColor: "#f87171",
    });

    candles.setData(
      payload.candles.map((c) => ({
        time: c.time as Time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    const volume = chart.addSeries(HistogramSeries, {
      color: "rgba(0, 200, 229, 0.28)",
      priceFormat: { type: "volume" },
      priceScaleId: "",
    });
    volume.priceScale().applyOptions({
      scaleMargins: { top: 0.78, bottom: 0 },
    });
    volume.setData(
      payload.candles.map((c) => ({
        time: c.time as Time,
        value: c.volume,
        color: c.close >= c.open ? "rgba(52, 211, 153, 0.28)" : "rgba(248, 113, 113, 0.28)",
      }))
    );

    chart.timeScale().fitContent();

    const ro = new ResizeObserver(() => {
      if (el) chart.applyOptions({ width: el.clientWidth });
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [payload, expanded]);

  return (
    <div className="card-surface space-y-3 rounded-2xl p-4 sm:p-5" dir="ltr">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <BarChart3 className="h-4 w-4 text-cyan-400" />
          <span>{l.title}</span>
          {payload && (
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
              {payload.source}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-lg border border-slate-700 bg-[#070b16] p-0.5">
            {TIMEFRAMES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTf(t)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  tf === t
                    ? "bg-cyan-400/20 text-cyan-200"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-label={l.toggleFullscreen}
            className="rounded-lg border border-slate-700 bg-[#070b16] p-1.5 text-slate-300 hover:text-white"
          >
            {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex h-[320px] items-center justify-center rounded-xl border border-slate-800/80 bg-[#080d19] text-xs text-slate-400">
          {l.loading}
        </div>
      )}

      {!loading && error && (
        <div className="flex h-[220px] flex-col items-center justify-center gap-2 rounded-xl border border-slate-800/80 bg-[#080d19] px-4 text-center text-xs text-slate-300">
          <AlertTriangle className="h-5 w-5 text-amber-300" />
          <span>{error}</span>
          <span className="text-[11px] text-slate-500">{l.noFake}</span>
        </div>
      )}

      {!loading && payload && payload.candles.length > 0 && (
        <div
          ref={containerRef}
          className="w-full overflow-hidden rounded-xl border border-slate-800/80"
        />
      )}
    </div>
  );
}
