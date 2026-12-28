"use client";

import { t5, type Lang } from "@/lib/i18n";
import type { RiskLevel } from "@/lib/radar/types";

const LEVEL_STROKE: Record<RiskLevel, string> = {
  lower_risk: "#00C8E5",
  moderate: "#F4C44E",
  elevated: "#FB7185",
  high: "#F43F5E",
  insufficient_data: "#64748B",
};

export default function RiskGaugeCard({
  score,
  riskLevel,
  coverage,
  confidence,
  lang,
}: {
  score: number | null;
  riskLevel: RiskLevel;
  coverage: number;
  confidence: number;
  lang: Lang;
}) {
  const stroke = LEVEL_STROKE[riskLevel];
  const pct = score !== null ? Math.max(0, Math.min(100, score)) : 0;

  // Semicircle arc math (r = 74, circumference half = pi * 74 ≈ 232.48)
  const r = 74;
  const halfLen = Math.PI * r;
  const dashOffset = halfLen * (1 - pct / 100);

  const levelLabel: Record<RiskLevel, string> = {
    lower_risk: t5(lang, {
      en: "Lower Observed Risk",
      ar: "مخاطر مرصودة أقل",
      zh: "观察到的风险较低",
      es: "Menor riesgo observado",
      ru: "Ниже наблюдаемый риск",
    }),
    moderate: t5(lang, {
      en: "Moderate Risk",
      ar: "مخاطر متوسطة",
      zh: "中等风险",
      es: "Riesgo moderado",
      ru: "Средний риск",
    }),
    elevated: t5(lang, {
      en: "Elevated Risk",
      ar: "مخاطر مرتفعة",
      zh: "较高风险",
      es: "Riesgo elevado",
      ru: "Повышенный риск",
    }),
    high: t5(lang, {
      en: "High Risk",
      ar: "مخاطر مرتفعة جداً",
      zh: "高风险",
      es: "Riesgo alto",
      ru: "Высокий риск",
    }),
    insufficient_data: t5(lang, {
      en: "Insufficient Data",
      ar: "بيانات غير كافية",
      zh: "数据不足",
      es: "Datos insuficientes",
      ru: "Недостаточно данных",
    }),
  };

  return (
    <div className="flex h-full flex-col items-center justify-between rounded-2xl border border-slate-800/90 bg-[#0d1526] p-5">
      <div className="text-center text-xs font-semibold text-slate-300">
        {t5(lang, {
          en: "Checked Indicators Score",
          ar: "درجة المؤشرات المفحوصة",
          zh: "已检查指标评分",
          es: "Puntuación de indicadores",
          ru: "Оценка проверенных индикаторов",
        })}
      </div>

      <div className="relative my-2 flex w-full max-w-[220px] flex-col items-center" dir="ltr">
        <svg viewBox="0 0 180 105" className="w-full overflow-visible" aria-hidden="true">
          {/* Background track */}
          <path
            d="M 16 92 A 74 74 0 0 1 164 92"
            fill="none"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Subtle ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const angle = Math.PI * (1 - t);
            const x1 = 90 + Math.cos(angle) * 60;
            const y1 = 92 - Math.sin(angle) * 60;
            const x2 = 90 + Math.cos(angle) * 65;
            const y2 = 92 - Math.sin(angle) * 65;
            return (
              <line
                key={t}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(148,163,184,0.35)"
                strokeWidth="1.5"
              />
            );
          })}
          {/* Progress arc */}
          {score !== null && (
            <path
              d="M 16 92 A 74 74 0 0 1 164 92"
              fill="none"
              stroke={stroke}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={halfLen}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 0.6s ease" }}
            />
          )}
        </svg>

        <div className="-mt-11 text-center">
          <div className="font-mono-num text-3xl font-extrabold text-white">
            {score !== null ? score : "—"}
          </div>
          <div className="text-[11px] font-semibold" style={{ color: stroke }}>
            {levelLabel[riskLevel]}
          </div>
        </div>
      </div>

      <div className="mt-3 grid w-full grid-cols-2 gap-2 border-t border-slate-800/80 pt-3 text-center text-[11px]">
        <div>
          <div className="text-slate-400">
            {t5(lang, { en: "Coverage", ar: "التغطية", zh: "覆盖率", es: "Cobertura", ru: "Покрытие" })}
          </div>
          <div className="font-mono-num mt-0.5 text-sm font-bold text-cyan-300">
            {Math.round(coverage * 100)}%
          </div>
        </div>
        <div>
          <div className="text-slate-400">
            {t5(lang, { en: "Confidence", ar: "الثقة", zh: "置信度", es: "Confianza", ru: "Уверенность" })}
          </div>
          <div className="font-mono-num mt-0.5 text-sm font-bold text-amber-300">
            {Math.round(confidence * 100)}%
          </div>
        </div>
      </div>

      <p className="mt-2 text-center text-[10px] text-slate-500">
        {t5(lang, {
          en: "Higher = fewer observed flags · Not a safety guarantee",
          ar: "الأعلى = مؤشرات خطر أقل · ليس ضماناً للأمان",
          zh: "分值越高 = 观察到的风险信号越少 · 非安全保证",
          es: "Más alto = menos señales · No garantiza seguridad",
          ru: "Выше = меньше сигналов · Не гарантия безопасности",
        })}
      </p>
    </div>
  );
}
