"use client";

import { t5, type Lang } from "@/lib/i18n";
import type { SecurityCheckItem } from "@/lib/radar/types";

export default function RadarScopeCard({
  checks,
  lang,
}: {
  checks: SecurityCheckItem[];
  lang: Lang;
}) {
  const highRiskCount = checks.filter((c) => c.status === "high_risk").length;
  const warningCount = checks.filter((c) => c.status === "warning").length;
  const verifiedCount = checks.filter(
    (c) => c.status === "verified" || c.status === "not_applicable"
  ).length;
  const unverifiedCount = checks.filter(
    (c) => c.status === "unknown" || c.status === "unavailable"
  ).length;

  const flaggedTotal = highRiskCount + warningCount;

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0d1526] p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-semibold text-slate-300">
            {t5(lang, {
              en: "Observed Risk Signals",
              ar: "مؤشرات الخطر المرصودة",
              zh: "观察到的风险信号",
              es: "Señales de riesgo",
              ru: "Сигналы риска",
            })}
          </div>
          <div className="font-mono-num mt-0.5 text-2xl font-extrabold text-white">
            {String(flaggedTotal).padStart(2, "0")}
          </div>
        </div>
        <span className="rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-semibold text-cyan-200">
          {t5(lang, {
            en: "On-Chain Scan",
            ar: "فحص مباشر",
            zh: "链上扫描",
            es: "Escaneo",
            ru: "Скан",
          })}
        </span>
      </div>

      {/* Concentric radar scope SVG */}
      <div className="relative mx-auto my-2 flex h-36 w-36 items-center justify-center" dir="ltr">
        <div
          aria-hidden="true"
          className="animate-radar-sweep absolute inset-0 rounded-full opacity-75"
          style={{
            background:
              "conic-gradient(from 0deg, rgba(0,200,229,0.22), transparent 70deg)",
          }}
        />
        <svg viewBox="0 0 140 140" className="relative h-full w-full" aria-hidden="true">
          <circle cx="70" cy="70" r="64" fill="none" stroke="rgba(0,200,229,0.25)" strokeWidth="1" />
          <circle cx="70" cy="70" r="44" fill="none" stroke="rgba(0,200,229,0.2)" strokeWidth="1" />
          <circle cx="70" cy="70" r="24" fill="none" stroke="rgba(0,200,229,0.22)" strokeWidth="1" />
          <line x1="70" y1="6" x2="70" y2="134" stroke="rgba(148,163,184,0.14)" strokeWidth="1" />
          <line x1="6" y1="70" x2="134" y2="70" stroke="rgba(148,163,184,0.14)" strokeWidth="1" />
          <circle cx="70" cy="70" r="4" fill="#00C8E5" />

          {highRiskCount > 0 && (
            <circle cx="46" cy="48" r="5" fill="#F43F5E" />
          )}
          {warningCount > 0 && (
            <circle cx="96" cy="54" r="4.5" fill="#F4C44E" />
          )}
          {verifiedCount > 0 && (
            <circle cx="88" cy="96" r="4" fill="#34D399" />
          )}
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-1.5 border-t border-slate-800/80 pt-3 text-[11px]">
        <div className="flex items-center justify-between rounded-lg bg-[#080d19] px-2.5 py-1">
          <span className="text-rose-300">
            {t5(lang, { en: "High", ar: "مرتفع", zh: "高", es: "Alto", ru: "Выс." })}
          </span>
          <span className="font-mono-num font-bold text-white">{highRiskCount}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-[#080d19] px-2.5 py-1">
          <span className="text-amber-300">
            {t5(lang, { en: "Caution", ar: "انتباه", zh: "注意", es: "Aviso", ru: "Вним." })}
          </span>
          <span className="font-mono-num font-bold text-white">{warningCount}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-[#080d19] px-2.5 py-1">
          <span className="text-emerald-300">
            {t5(lang, { en: "OK", ar: "سليم", zh: "正常", es: "OK", ru: "OK" })}
          </span>
          <span className="font-mono-num font-bold text-white">{verifiedCount}</span>
        </div>
        <div className="flex items-center justify-between rounded-lg bg-[#080d19] px-2.5 py-1">
          <span className="text-slate-400">
            {t5(lang, { en: "N/A", ar: "غير متاح", zh: "未知", es: "N/D", ru: "Н/Д" })}
          </span>
          <span className="font-mono-num font-bold text-slate-200">{unverifiedCount}</span>
        </div>
      </div>
    </div>
  );
}
