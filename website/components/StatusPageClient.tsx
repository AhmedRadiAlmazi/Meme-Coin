"use client";

import { useEffect, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import RadarShell, { useRadarLang } from "@/components/RadarShell";
import { t5 } from "@/lib/i18n";

interface HealthResponse {
  ok: boolean;
  service: string;
  status: "operational" | "degraded" | "down";
  checkedAt: string;
  providers: Array<{
    provider: string;
    status: "operational" | "degraded" | "down";
    circuitState: string;
    lastSuccessAt: string | null;
    lastErrorAt: string | null;
    budgetUtilizationPct: number;
  }>;
}

export default function StatusPageClient() {
  const [lang, setLang] = useRadarLang();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const l = {
    section: t5(lang, { en: "System Status", ar: "حالة النظام", zh: "系统状态", es: "Estado del sistema", ru: "Статус системы" }),
    title: t5(lang, { en: "FALQO Radar System Status", ar: "حالة خدمات FALQO Radar", zh: "FALQO Radar 系统状态", es: "Estado del sistema FALQO Radar", ru: "Статус системы FALQO Radar" }),
    subtitle: t5(lang, {
      en: "Public health view of providers and free-tier budget utilization.",
      ar: "مراقبة عامة لحالة المزودين وحدود الاستخدام المجانية دون كشف أي تفاصيل حساسة.",
      zh: "各数据提供商的公开健康状况与免费额度使用率概览。",
      es: "Vista pública del estado de los proveedores y uso de la cuota gratuita.",
      ru: "Публичный статус провайдеров и использования бесплатных лимитов.",
    }),
    checking: t5(lang, { en: "Checking...", ar: "جارٍ الفحص...", zh: "检查中...", es: "Comprobando...", ru: "Проверка..." }),
    status: t5(lang, { en: "Status", ar: "الحالة", zh: "状态", es: "Estado", ru: "Статус" }),
    budget: t5(lang, { en: "Daily Budget Used", ar: "استهلاك الحصة اليومية", zh: "今日额度使用率", es: "Cuota diaria usada", ru: "Дневной лимит" }),
    circuit: t5(lang, { en: "Circuit", ar: "حالة القاطع", zh: "熔断器状态", es: "Circuito", ru: "Состояние цепи" }),
    operational: t5(lang, { en: "Operational", ar: "تعمل بشكل طبيعي", zh: "运行正常", es: "Operativo", ru: "Работает" }),
    degraded: t5(lang, { en: "Degraded", ar: "أداء منخفض", zh: "性能下降", es: "Degradado", ru: "Снижено" }),
    down: t5(lang, { en: "Down", ar: "متوقفة", zh: "中断", es: "Caído", ru: "Недоступно" }),
    unavailable: t5(lang, { en: "Unavailable", ar: "غير متوفرة", zh: "不可用", es: "No disponible", ru: "Недоступно" }),
    closed: t5(lang, { en: "Closed (OK)", ar: "مغلق (سليم)", zh: "关闭（正常）", es: "Cerrado (OK)", ru: "Закрыто (ОК)" }),
    open: t5(lang, { en: "Open (Tripped)", ar: "مفتوح (متوقف)", zh: "开启（已熔断）", es: "Abierto (Detenido)", ru: "Открыто (Стоп)" }),
    halfOpen: t5(lang, { en: "Half-Open", ar: "نصف مفتوح", zh: "半开", es: "Semiabierto", ru: "Полуоткрыто" }),
  };

  function statusLabel(s?: string) {
    if (s === "operational") return l.operational;
    if (s === "degraded") return l.degraded;
    if (s === "down") return l.down;
    return l.unavailable;
  }

  function circuitLabel(c: string) {
    if (c === "closed") return l.closed;
    if (c === "open") return l.open;
    return l.halfOpen;
  }

  useEffect(() => {
    fetch("/api/v1/health")
      .then((r) => r.json())
      .then((json: HealthResponse) => setHealth(json))
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <RadarShell lang={lang} onChangeLang={setLang} sectionTitle={l.section}>
      <div className="space-y-6">
        <div className="card-surface rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">{l.title}</h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{l.subtitle}</p>
            </div>
            <span className="status-badge badge-verified">
              <Activity className="h-3.5 w-3.5" />
              {loading ? l.checking : statusLabel(health?.status)}
            </span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {health?.providers.map((p) => {
            const Icon =
              p.status === "operational"
                ? CheckCircle2
                : p.status === "degraded"
                  ? AlertTriangle
                  : XCircle;
            const tone =
              p.status === "operational"
                ? "text-emerald-400"
                : p.status === "degraded"
                  ? "text-amber-300"
                  : "text-rose-400";

            return (
              <div key={p.provider} className="card-surface space-y-2 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-sm font-semibold text-white">
                    {p.provider}
                  </span>
                  <Icon className={`h-4 w-4 ${tone}`} />
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>{l.status}</span>
                  <span className={tone}>{statusLabel(p.status)}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>{l.budget}</span>
                  <span className="font-mono-num text-slate-200">
                    {p.budgetUtilizationPct}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span>{l.circuit}</span>
                  <span className="font-mono-num text-slate-200">
                    {circuitLabel(p.circuitState)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </RadarShell>
  );
}
