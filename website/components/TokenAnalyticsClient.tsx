"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Download,
  ExternalLink,
  HelpCircle,
  MinusCircle,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Star,
  Users,
  XCircle,
} from "lucide-react";
import RadarShell, { useRadarLang } from "@/components/RadarShell";
import TokenChart from "@/components/TokenChart";
import TokenHoldersPanel from "@/components/TokenHoldersPanel";
import AuthenticityGuideCard from "@/components/AuthenticityGuideCard";
import RadarScopeCard from "@/components/RadarScopeCard";
import RiskGaugeCard from "@/components/RiskGaugeCard";
import { getLangLocale, t5, type Lang } from "@/lib/i18n";
import { detectTokenAnomalies } from "@/lib/radar/anomalies";
import {
  formatCheckStatusLabel,
  formatCompactUsd,
  formatExactUsd,
  formatHardCapLabel,
  formatPairAge,
} from "@/lib/radar/format";
import {
  exportTokenReportCsv,
  exportTokenReportJson,
  formatShareSummary,
} from "@/lib/radar/reports";
import { isInWatchlist, toggleWatchlistItem } from "@/lib/radar/watchlists";
import { recordRecentToken } from "@/lib/radar/recent";

const HARD_CAP_LABELS: Record<string, Record<Lang, string>> = {
  active_mint_authority: {
    en: "Active Mint Authority (score capped at 59)",
    ar: "صلاحية الإصدار نشطة — يمكن إصدار عملات إضافية (سقف الدرجة 59)",
    zh: "铸造权限仍启用（评分上限 59）",
    es: "Autoridad de emisión activa (tope de puntuación 59)",
    ru: "Активные права минта (макс. балл 59)",
  },
  active_freeze_authority: {
    en: "Active Freeze Authority (score capped at 74)",
    ar: "صلاحية التجميد نشطة — يمكن تجميد الحسابات (سقف الدرجة 74)",
    zh: "冻结权限仍启用（评分上限 74）",
    es: "Autoridad de congelación activa (tope 74)",
    ru: "Активные права заморозки (макс. балл 74)",
  },
  token_2022_permanent_delegate: {
    en: "Token-2022 Permanent Delegate enabled (score capped at 55)",
    ar: "مفوض دائم مفعّل في Token-2022 (سقف الدرجة 55)",
    zh: "Token-2022 永久代理已启用（评分上限 55）",
    es: "Delegado permanente Token-2022 activo (tope 55)",
    ru: "Постоянный делегат Token-2022 (макс. балл 55)",
  },
  token_2022_default_frozen: {
    en: "Token-2022 Default Account State is Frozen (score capped at 34)",
    ar: "الحالة الافتراضية للحسابات مجمدة في Token-2022 (سقف الدرجة 34)",
    zh: "Token-2022 默认账户状态为冻结（评分上限 34）",
    es: "Estado predeterminado congelado en Token-2022 (tope 34)",
    ru: "Состояние счетов по умолчанию заморожено (макс. балл 34)",
  },
};
import type {
  ApiEnvelope,
  CheckStatus,
  RiskLevel,
  SecurityCheckItem,
  TokenAnalysisResult,
} from "@/lib/radar/types";

function fmtUsd(val: number | null) {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val < 0.001) return `$${val.toFixed(8)}`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

const RISK_BADGE: Record<RiskLevel, string> = {
  lower_risk: "badge-neutral-risk",
  moderate: "badge-pending",
  elevated: "badge-danger",
  high: "badge-danger",
  insufficient_data: "badge-unavailable",
};

const RISK_LABELS: Record<RiskLevel, Record<Lang, string>> = {
  lower_risk: {
    en: "Lower Observed Risk",
    ar: "مخاطر مرصودة أقل",
    zh: "观察到的风险较低",
    es: "Menor riesgo observado",
    ru: "Меньший наблюдаемый риск",
  },
  moderate: {
    en: "Moderate Risk",
    ar: "مخاطر متوسطة",
    zh: "中等风险",
    es: "Riesgo moderado",
    ru: "Умеренный риск",
  },
  elevated: {
    en: "Elevated Risk",
    ar: "مخاطر مرتفعة",
    zh: "较高风险",
    es: "Riesgo elevado",
    ru: "Повышенный риск",
  },
  high: {
    en: "High Risk",
    ar: "مخاطر مرتفعة جداً",
    zh: "高风险",
    es: "Riesgo alto",
    ru: "Высокий риск",
  },
  insufficient_data: {
    en: "Insufficient Data",
    ar: "بيانات غير كافية للتقييم",
    zh: "数据不足",
    es: "Datos insuficientes",
    ru: "Недостаточно данных",
  },
};

const CHECK_LABELS: Record<string, Record<Lang, string>> = {
  mint_authority: {
    en: "Mint Authority",
    ar: "صلاحية الإصدار (Mint Authority)",
    zh: "铸造权限 (Mint Authority)",
    es: "Autoridad de emisión (Mint)",
    ru: "Право выпуска (Mint Authority)",
  },
  freeze_authority: {
    en: "Freeze Authority",
    ar: "صلاحية التجميد (Freeze Authority)",
    zh: "冻结权限 (Freeze Authority)",
    es: "Autoridad de congelación (Freeze)",
    ru: "Право заморозки (Freeze Authority)",
  },
  metadata_mutability: {
    en: "Metadata Mutability",
    ar: "قابلية تعديل البيانات الوصفية",
    zh: "元数据可变性",
    es: "Mutabilidad de metadatos",
    ru: "Изменяемость метаданных",
  },
  token_2022_extensions: {
    en: "Token-2022 Extensions",
    ar: "امتدادات Token-2022",
    zh: "Token-2022 扩展",
    es: "Extensiones Token-2022",
    ru: "Расширения Token-2022",
  },
  token_2022_permanent_delegate: {
    en: "Permanent Delegate",
    ar: "المفوض الدائم (Permanent Delegate)",
    zh: "永久授权人 (Permanent Delegate)",
    es: "Delegado permanente",
    ru: "Постоянный делегат",
  },
  token_2022_transfer_hook: {
    en: "Transfer Hook",
    ar: "خطاف التحويل (Transfer Hook)",
    zh: "转账钩子 (Transfer Hook)",
    es: "Gancho de transferencia (Transfer Hook)",
    ru: "Хук перевода (Transfer Hook)",
  },
  token_2022_transfer_fee: {
    en: "Transfer Fee",
    ar: "رسوم التحويل (Transfer Fee)",
    zh: "转账费用 (Transfer Fee)",
    es: "Comisión de transferencia",
    ru: "Комиссия за перевод",
  },
  token_2022_default_state: {
    en: "Default Account State",
    ar: "الحالة الافتراضية للحساب",
    zh: "默认账户状态",
    es: "Estado predeterminado de cuenta",
    ru: "Статус аккаунта по умолчанию",
  },
  holder_concentration: {
    en: "Holder Concentration",
    ar: "تركّز الملكية",
    zh: "持仓集中度",
    es: "Concentración de poseedores",
    ru: "Концентрация держателей",
  },
  liquidity_ratio: {
    en: "Liquidity / Market Cap Ratio",
    ar: "نسبة السيولة إلى القيمة السوقية",
    zh: "流动性 / 市值比率",
    es: "Relación Liquidez / Cap. mercado",
    ru: "Ликвидность / Капитализация",
  },
  liquidity_depth: {
    en: "Liquidity Depth",
    ar: "عمق السيولة",
    zh: "流动性深度",
    es: "Profundidad de liquidez",
    ru: "Глубина ликвидности",
  },
  pair_age: {
    en: "Primary Pair Age",
    ar: "عمر زوج التداول الأساسي",
    zh: "主交易对年龄",
    es: "Antigüedad del par principal",
    ru: "Возраст основной пары",
  },
  tx_balance: {
    en: "24h Buy / Sell Balance",
    ar: "توازن الشراء والبيع (24س)",
    zh: "24小时买卖平衡",
    es: "Balance compras / ventas 24h",
    ru: "Баланс покупок / продаж 24ч",
  },
  data_freshness: {
    en: "Data Freshness",
    ar: "حداثة البيانات",
    zh: "数据时效性",
    es: "Actualidad de datos",
    ru: "Актуальность данных",
  },
};

const STATUS_META: Record<
  CheckStatus,
  { labels: Record<Lang, string>; tone: string; Icon: typeof CheckCircle2 }
> = {
  verified: {
    labels: { en: "Observed OK", ar: "مرصود بدون خطر", zh: "已核查无异常", es: "Sin señal de riesgo", ru: "Без сигнала риска" },
    tone: "text-cyan-300",
    Icon: CheckCircle2,
  },
  warning: {
    labels: { en: "Warning", ar: "تحذير", zh: "警告", es: "Advertencia", ru: "Предупреждение" },
    tone: "text-amber-300",
    Icon: AlertTriangle,
  },
  high_risk: {
    labels: { en: "High Risk", ar: "خطر مرتفع", zh: "高风险", es: "Riesgo alto", ru: "Высокий риск" },
    tone: "text-rose-400",
    Icon: XCircle,
  },
  unknown: {
    labels: { en: "Unknown", ar: "غير معروف", zh: "未知", es: "Desconocido", ru: "Неизвестно" },
    tone: "text-slate-300",
    Icon: HelpCircle,
  },
  unavailable: {
    labels: { en: "Unavailable", ar: "غير متوفر", zh: "不可用", es: "No disponible", ru: "Недоступно" },
    tone: "text-slate-400",
    Icon: MinusCircle,
  },
  not_applicable: {
    labels: { en: "N/A", ar: "غير منطبق", zh: "不适用", es: "N/A", ru: "Н/П" },
    tone: "text-cyan-300",
    Icon: CheckCircle2,
  },
};

export default function TokenAnalyticsClient({
  chain,
  address,
}: {
  chain: string;
  address: string;
}) {
  const [lang, setLang] = useRadarLang();
  const [envelope, setEnvelope] = useState<ApiEnvelope<TokenAnalysisResult> | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [showHolders, setShowHolders] = useState(false);
  const [watched, setWatched] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);

  const l = {
    sectionFallback: t5(lang, { en: "Token Analytics", ar: "تحليل العملة", zh: "代币分析", es: "Análisis de token", ru: "Аналитика токена" }),
    loadErrTitle: t5(lang, { en: "Unable to load token analytics", ar: "تعذر تحميل بيانات العملة", zh: "无法加载代币分析数据", es: "No se pudo cargar el análisis", ru: "Не удалось загрузить аналитику" }),
    loadErrBody: t5(lang, {
      en: "Check the address format or try again later.",
      ar: "تحقق من صحة العنوان أو حاول مرة أخرى لاحقاً.",
      zh: "请检查地址格式或稍后重试。",
      es: "Comprueba el formato de la dirección o inténtalo más tarde.",
      ru: "Проверьте формат адреса или попробуйте позже.",
    }),
    backToRadar: t5(lang, { en: "Back to Radar", ar: "العودة إلى الرادار", zh: "返回雷达", es: "Volver al Radar", ru: "Назад к Radar" }),
    unnamed: t5(lang, { en: "Unnamed Token", ar: "عملة غير مسماة", zh: "未命名代币", es: "Token sin nombre", ru: "Токен без имени" }),
    copy: t5(lang, { en: "Copy", ar: "نسخ", zh: "复制", es: "Copiar", ru: "Копировать" }),
    copied: t5(lang, { en: "Copied", ar: "تم النسخ", zh: "已复制", es: "Copiado", ru: "Скопировано" }),
    watched: t5(lang, { en: "Watchlisted", ar: "في المراقبة", zh: "已自选", es: "En seguimiento", ru: "В избранном" }),
    addWatch: t5(lang, { en: "Watchlist", ar: "إضافة للمراقبة", zh: "加入自选", es: "Seguir", ru: "В избранное" }),
    sources: t5(lang, { en: "Sources", ar: "المصادر", zh: "来源", es: "Fuentes", ru: "Источники" }),
    updated: t5(lang, { en: "Updated", ar: "آخر تحديث", zh: "更新时间", es: "Actualizado", ru: "Обновлено" }),
    metaStatus: (s: string) => {
      if (s === "fresh") return t5(lang, { en: "fresh", ar: "مباشرة", zh: "实时", es: "reciente", ru: "актуально" });
      if (s === "cached") return t5(lang, { en: "cached", ar: "مخبأة", zh: "已缓存", es: "en caché", ru: "кэш" });
      if (s === "stale") return t5(lang, { en: "stale", ar: "قديمة", zh: "已过期", es: "antiguo", ru: "устарело" });
      if (s === "partial") return t5(lang, { en: "partial", ar: "جزئية", zh: "部分", es: "parcial", ru: "частично" });
      return t5(lang, { en: "unavailable", ar: "غير متوفرة", zh: "不可用", es: "no disponible", ru: "недоступно" });
    },
    riskScore: t5(lang, { en: "Risk Score (0–100)", ar: "مؤشر المخاطر (0–100)", zh: "风险评分 (0–100)", es: "Puntuación de riesgo (0–100)", ru: "Оценка риска (0–100)" }),
    requiresCov: t5(lang, { en: "Requires ≥ 60% data coverage", ar: "يتطلب تغطية بيانات ≥ 60%", zh: "需要 ≥ 60% 数据覆盖率", es: "Requiere ≥ 60% de cobertura", ru: "Требуется ≥ 60% покрытия" }),
    higherFewer: t5(lang, {
      en: "Score reflects checked factors only — never guarantees absolute safety.",
      ar: "الدرجة تعكس المؤشرات المفحوصة فقط ولا تضمن أماناً مطلقاً.",
      zh: "评分仅反映已检查的指标，绝不保证绝对安全。",
      es: "La puntuación refleja solo los factores evaluados; nunca garantiza seguridad absoluta.",
      ru: "Оценка отражает только проверенные факторы и не гарантирует абсолютную безопасность.",
    }),
    wsolSupplyNote: t5(lang, {
      en: "Note: Wrapped SOL (wSOL) is a native SOL wrapper whose SPL mint supply field reports 0 by protocol design.",
      ar: "ملاحظة: عملة Wrapped SOL (wSOL) هي غلاف للعملة الأصلية SOL ويعرض حقل المعروض 0 حسب تصميم البروتوكول.",
      zh: "注意：Wrapped SOL (wSOL) 是原生 SOL 封装代币，按协议设计其 SPL 铸造供应量字段显示为 0。",
      es: "Nota: Wrapped SOL (wSOL) es un wrapper nativo cuyo campo de suministro SPL informa 0 por diseño del protocolo.",
      ru: "Примечание: Wrapped SOL (wSOL) — обёртка нативного SOL, поэтому поле эмиссии SPL равно 0 по дизайну протокола.",
    }),
    coverage: t5(lang, { en: "Data Coverage", ar: "تغطية البيانات", zh: "数据覆盖率", es: "Cobertura de datos", ru: "Покрытие данных" }),
    missingNotSafe: t5(lang, { en: "Missing data does not mean safe", ar: "غياب البيانات لا يعني الأمان", zh: "数据缺失不代表安全", es: "Falta de datos no significa seguro", ru: "Отсутствие данных не значит безопасно" }),
    confidence: t5(lang, { en: "Data Confidence", ar: "ثقة البيانات", zh: "数据置信度", es: "Confianza de datos", ru: "Достоверность данных" }),
    methodologyVer: t5(lang, { en: "Methodology v", ar: "منهجية v", zh: "方法论 v", es: "Metodología v", ru: "Методология v" }),
    hardCaps: t5(lang, { en: "Hard risk caps applied:", ar: "قواعد سقف حرج مفعّلة:", zh: "已应用硬性风险上限：", es: "Límites críticos aplicados:", ru: "Применены жесткие лимиты риска:" }),
    marketMetrics: t5(lang, { en: "Market Metrics", ar: "البيانات السوقية", zh: "市场指标", es: "Métricas de mercado", ru: "Рыночные показатели" }),
    price: t5(lang, { en: "Price", ar: "السعر", zh: "价格", es: "Precio", ru: "Цена" }),
    marketCap: t5(lang, { en: "Market Cap", ar: "القيمة السوقية", zh: "市值", es: "Cap. mercado", ru: "Капитализация" }),
    fdv: t5(lang, { en: "FDV", ar: "القيمة المخففة (FDV)", zh: "FDV", es: "FDV", ru: "FDV" }),
    liquidity: t5(lang, { en: "Liquidity", ar: "السيولة", zh: "流动性", es: "Liquidez", ru: "Ликвидность" }),
    vol24h: t5(lang, { en: "24h Volume", ar: "حجم 24س", zh: "24小时成交量", es: "Volumen 24h", ru: "Объем 24ч" }),
    supply: t5(lang, { en: "Total Supply", ar: "إجمالي المعروض", zh: "总供应量", es: "Suministro total", ru: "Общее предложение" }),
    decimals: t5(lang, { en: "Decimals", ar: "الخانات العشرية", zh: "小数位数", es: "Decimales", ru: "Знаки" }),
    pairAge: t5(lang, { en: "Pair Age", ar: "عمر الزوج", zh: "交易对年龄", es: "Antigüedad del par", ru: "Возраст пары" }),
    loadChart: t5(lang, { en: "Load Historical Chart (OHLCV)", ar: "عرض المخطط التاريخي (OHLCV)", zh: "加载历史 K 线图 (OHLCV)", es: "Cargar gráfico histórico (OHLCV)", ru: "Загрузить график (OHLCV)" }),
    loadHolders: t5(lang, { en: "Load Top 20 Holders", ar: "تحليل أكبر 20 حساب توكن", zh: "加载前 20 大持仓账户", es: "Cargar Top 20 poseedores", ru: "Загрузить топ-20 держателей" }),
    anomaliesTitle: t5(lang, {
      en: "Indicators Warranting Further Review",
      ar: "مؤشرات تستدعي المزيد من الفحص",
      zh: "需要进一步核查的指标",
      es: "Indicadores que requieren revisión adicional",
      ru: "Индикаторы, требующие проверки",
    }),
    securityTitle: t5(lang, { en: "Security & Contract Checks", ar: "فحوصات الأمان والصلاحيات", zh: "安全与合约检查", es: "Controles de seguridad y contrato", ru: "Проверки безопасности и контракта" }),
    viewMethodology: t5(lang, { en: "View risk methodology →", ar: "عرض منهجية التقييم ←", zh: "查看风险方法论 →", es: "Ver metodología →", ru: "Методология оценки →" }),
    evidence: t5(lang, { en: "Evidence", ar: "الدليل", zh: "证据", es: "Evidencia", ru: "Доказательство" }),
    exportJson: t5(lang, { en: "Export JSON", ar: "تصدير JSON", zh: "导出 JSON", es: "Exportar JSON", ru: "Экспорт JSON" }),
    exportCsv: t5(lang, { en: "Export CSV", ar: "تصدير CSV", zh: "导出 CSV", es: "Exportar CSV", ru: "Экспорт CSV" }),
    shareSummary: t5(lang, { en: "Share Summary", ar: "نسخ ملخص", zh: "复制摘要", es: "Copiar resumen", ru: "Копировать сводку" }),
    shareCopied: t5(lang, { en: "Summary copied", ar: "تم نسخ الملخص", zh: "已复制摘要", es: "Resumen copiado", ru: "Сводка скопирована" }),
    coverageCapNote: t5(lang, {
      en: "Max current coverage is 80% until holder concentration & metadata mutability checks are integrated into scoring.",
      ar: "الحد الأقصى الحالي للتغطية هو 80% لحين دمج فحوصات تركّز الملكية وقابلية تعديل الميتاداتا في التقييم.",
      zh: "在持仓集中度与元数据可变性纳入评分前，当前最高数据覆盖率为 80%。",
      es: "La cobertura máxima actual es 80% hasta integrar concentración de poseedores y mutabilidad de metadatos.",
      ru: "Максимальное покрытие сейчас 80% до включения концентрации и изменяемости метаданных в оценку.",
    }),
    disclaimer: t5(lang, {
      en: "Informational only — not investment advice. Missing data does not mean a token is safe.",
      ar: "تحليل معلوماتي فقط وليس توصية استثمارية. عدم توفر البيانات لا يعني أن العملة آمنة.",
      zh: "仅供参考，不构成投资建议。数据缺失并不意味着代币安全。",
      es: "Solo informativo — no es asesoramiento de inversión. La falta de datos no indica seguridad.",
      ru: "Только для информации — не инвестиционный совет. Отсутствие данных не означает безопасность.",
    }),
  };

  useEffect(() => {
    setWatched(isInWatchlist(chain, address));
  }, [chain, address]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/v1/token/${encodeURIComponent(chain)}/${encodeURIComponent(address)}`)
      .then((r) => r.json())
      .then((json: ApiEnvelope<TokenAnalysisResult>) => {
        if (active) {
          setEnvelope(json);
          if (json.ok && json.data) {
            recordRecentToken({
              chain: json.data.core.chain,
              address: json.data.core.address,
              symbol: json.data.market?.symbol ?? null,
              name: json.data.market?.name ?? null,
              viewedAt: new Date().toISOString(),
            });
          }
        }
      })
      .catch(() => {
        if (active) setEnvelope(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [chain, address]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  const data = envelope?.data ?? null;

  return (
    <RadarShell
      lang={lang}
      onChangeLang={setLang}
      sectionTitle={data?.market?.symbol ? `$${data.market.symbol}` : l.sectionFallback}
    >
      {loading && (
        <div className="space-y-4" aria-busy="true">
          <div className="card-surface rounded-2xl p-6">
            <div className="skeleton h-7 w-64" />
            <div className="skeleton mt-3 h-4 w-96 max-w-full" />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[1, 2, 3].map((k) => (
              <div key={k} className="card-surface rounded-xl p-5">
                <div className="skeleton h-5 w-32" />
                <div className="skeleton mt-3 h-8 w-20" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && (!envelope || !envelope.ok || !data) && (
        <div className="card-surface rounded-2xl border-rose-400/30 p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-rose-400" />
          <h1 className="font-display mt-3 text-xl font-bold text-white">{l.loadErrTitle}</h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {envelope?.errors?.[0]?.message || l.loadErrBody}
          </p>
          <Link href="/radar" className="btn-secondary mt-5 inline-flex text-xs">
            {l.backToRadar}
          </Link>
        </div>
      )}

      {!loading && envelope && data && (
        <div className="space-y-6">
          <section className="card-surface rounded-2xl p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {data.market?.logoUrl && (
                    <img
                      src={data.market.logoUrl}
                      alt={data.market.symbol ?? "Token logo"}
                      width={36}
                      height={36}
                      className="h-9 w-9 rounded-full border border-slate-700 object-cover"
                    />
                  )}
                  <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
                    {data.market?.name || l.unnamed}
                  </h1>
                  {data.market?.symbol && (
                    <bdi
                      dir="ltr"
                      className="font-mono-num rounded bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300"
                    >
                      ${data.market.symbol}
                    </bdi>
                  )}
                  <span className="status-badge badge-planned">{data.core.chain}</span>
                  <span className="font-mono-num rounded bg-slate-800 px-2 py-0.5 text-xs text-cyan-200">
                    {data.core.program}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <code className="font-mono-num break-all text-xs text-[var(--text-muted)]">
                    {data.core.address}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-200 hover:border-cyan-400/60"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copied ? l.copied : l.copy}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    toggleWatchlistItem({
                      chain: data.core.chain,
                      address: data.core.address,
                      symbol: data.market?.symbol ?? null,
                      name: data.market?.name ?? null,
                      addedAt: new Date().toISOString(),
                    });
                    setWatched((w) => !w);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    watched
                      ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
                      : "border-slate-700 bg-slate-800/80 text-slate-200 hover:border-amber-400/40"
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${watched ? "fill-amber-300" : ""}`} />
                  {watched ? l.watched : l.addWatch}
                </button>
                <span className={`status-badge ${RISK_BADGE[data.risk.riskLevel]}`}>
                  {data.risk.riskLevel === "lower_risk" ? (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  )}
                  {RISK_LABELS[data.risk.riskLevel][lang]}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-800/80 pt-3 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-cyan-400" />
                {l.sources}:{" "}
                <strong className="text-slate-200">{envelope.meta.source.join(", ") || "—"}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                {l.updated}:{" "}
                <span className="font-mono-num text-slate-200">
                  {new Date(envelope.meta.fetchedAt).toLocaleString(getLangLocale(lang))}
                </span>
              </span>
              <span className="status-badge badge-unavailable">
                {l.metaStatus(envelope.meta.status)}
              </span>
            </div>
          </section>

          {/* Bento Dashboard Row: Radar Scope + Risk Gauge + Token Overview */}
          <section className="grid gap-4 md:grid-cols-3">
            <RadarScopeCard checks={data.checks} lang={lang} />
            <RiskGaugeCard
              score={data.risk.score}
              riskLevel={data.risk.riskLevel}
              coverage={data.risk.dataCoverage}
              confidence={data.risk.dataConfidence}
              lang={lang}
            />
            <div className="flex h-full flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#0d1526] p-5">
              <div className="mb-3 text-xs font-semibold text-slate-300">
                {t5(lang, {
                  en: "Token Overview",
                  ar: "ملخص العملة",
                  zh: "代币概览",
                  es: "Resumen del token",
                  ru: "Обзор токена",
                })}
              </div>
              <dl className="flex-1 divide-y divide-slate-800/70 text-xs">
                {[
                  { k: l.price, v: formatCompactUsd(data.market?.priceUsd) },
                  { k: l.marketCap, v: formatCompactUsd(data.market?.marketCap) },
                  { k: l.fdv, v: formatCompactUsd(data.market?.fdv) },
                  { k: l.liquidity, v: formatCompactUsd(data.market?.liquidityUsd) },
                  { k: l.vol24h, v: formatCompactUsd(data.market?.volume24hUsd) },
                  { k: l.supply, v: data.core.totalSupplyFormatted ?? "—" },
                  { k: l.pairAge, v: formatPairAge(data.market?.pairAgeHours, lang), isText: true },
                  {
                    k: t5(lang, { en: "Standard", ar: "المعيار", zh: "标准", es: "Estándar", ru: "Стандарт" }),
                    v: data.core.program,
                  },
                ].map((row) => (
                  <div key={row.k} className="flex items-center justify-between gap-2 py-2">
                    <dt className="text-slate-400">{row.k}</dt>
                    <dd
                      className={`font-semibold text-white ${
                        "isText" in row && row.isText ? "" : "font-mono-num"
                      }`}
                    >
                      {row.v}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {data.core.address === "So11111111111111111111111111111111111111112" &&
            data.core.totalSupplyRaw === "0" && (
              <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/10 p-3.5 text-xs text-cyan-100">
                {l.wsolSupplyNote}
              </div>
            )}

          {data.risk.hardCapsApplied.length > 0 && (
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 text-xs text-rose-200 space-y-1">
              <strong className="block">{l.hardCaps}</strong>
              <ul className="list-disc space-y-0.5 ps-5">
                {data.risk.hardCapsApplied.map((code) => (
                  <li key={code}>
                    {HARD_CAP_LABELS[code]?.[lang] ?? code}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <section className="space-y-3">
            <h2 className="font-display text-lg font-bold text-white">{l.marketMetrics}</h2>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[
                { label: l.price, val: formatCompactUsd(data.market?.priceUsd), exact: formatExactUsd(data.market?.priceUsd) },
                { label: l.marketCap, val: formatCompactUsd(data.market?.marketCap), exact: formatExactUsd(data.market?.marketCap) },
                { label: l.fdv, val: formatCompactUsd(data.market?.fdv), exact: formatExactUsd(data.market?.fdv) },
                { label: l.liquidity, val: formatCompactUsd(data.market?.liquidityUsd), exact: formatExactUsd(data.market?.liquidityUsd) },
                { label: l.vol24h, val: formatCompactUsd(data.market?.volume24hUsd), exact: formatExactUsd(data.market?.volume24hUsd) },
                { label: l.supply, val: data.core.totalSupplyFormatted ?? "—", exact: data.core.totalSupplyRaw ?? undefined },
                { label: l.decimals, val: data.core.decimals?.toString() ?? "—", exact: undefined },
                {
                  label: l.pairAge,
                  val: formatPairAge(data.market?.pairAgeHours, lang),
                  exact: data.market?.pairAgeHours != null ? `${data.market.pairAgeHours}h` : undefined,
                },
              ].map((m) => (
                <div key={m.label} className="card-surface rounded-xl p-4" title={m.exact}>
                  <div className="text-xs text-[var(--text-muted)]">{m.label}</div>
                  <div
                    className={`mt-1 text-base font-bold text-white ${
                      m.label === l.pairAge ? "" : "font-mono-num"
                    }`}
                  >
                    {m.val}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {data.core.chain === "solana" && !showChart && (
                <button
                  type="button"
                  onClick={() => setShowChart(true)}
                  className="btn-secondary px-4 py-2.5 text-xs"
                >
                  <BarChart3 className="h-4 w-4 text-cyan-400" />
                  {l.loadChart}
                </button>
              )}
              {!showHolders && (
                <button
                  type="button"
                  onClick={() => setShowHolders(true)}
                  className="btn-secondary px-4 py-2.5 text-xs"
                >
                  <Users className="h-4 w-4 text-cyan-400" />
                  {l.loadHolders}
                </button>
              )}
            </div>
            {data.core.chain === "solana" && showChart && (
              <TokenChart
                chain={data.core.chain}
                address={data.core.address}
                poolAddress={data.market?.pairAddress}
                lang={lang}
              />
            )}
            {showHolders && (
              <TokenHoldersPanel
                chain={data.core.chain}
                address={data.core.address}
                lang={lang}
              />
            )}
          </section>

          {(() => {
            const anomalies = detectTokenAnomalies(data.market);
            if (anomalies.length === 0) return null;
            return (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold text-white">{l.anomaliesTitle}</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {anomalies.map((a) => (
                    <div
                      key={a.id}
                      className="card-surface space-y-1.5 rounded-xl border-amber-400/25 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-200">
                          <AlertTriangle className="h-4 w-4 shrink-0" />
                          {a.title[lang]}
                        </span>
                        <span className="font-mono-num rounded bg-amber-500/15 px-1.5 py-0.5 text-xs text-amber-300">
                          {a.metricValue}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                        {a.note[lang]}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            );
          })()}

          <AuthenticityGuideCard
            chain={data.core.chain}
            address={data.core.address}
            symbol={data.market?.symbol}
            lang={lang}
          />

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white">{l.securityTitle}</h2>
              <Link href="/methodology" className="text-xs text-cyan-300 hover:underline">
                {l.viewMethodology}
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.checks.map((chk: SecurityCheckItem) => {
                const st = STATUS_META[chk.status];
                const Icon = st.Icon;
                const title = CHECK_LABELS[chk.id]?.[lang] ?? chk.id;
                return (
                  <div key={chk.id} className="card-surface flex flex-col justify-between gap-2 rounded-xl p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${st.tone}`} />
                        <span className="text-sm font-semibold text-white">{title}</span>
                      </div>
                      <span className="font-mono-num shrink-0 rounded bg-slate-800/80 px-1.5 py-0.5 text-xs text-slate-200">
                        {chk.points !== null ? `${chk.points}/${chk.maxPoints}` : `—/${chk.maxPoints}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span className={st.tone}>
                        {formatCheckStatusLabel(chk.status, chk.id, chk.value, lang)}
                      </span>
                      <span className="font-mono-num max-w-[140px] truncate">
                        {chk.value ?? "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-800/70 pt-2 text-[11px] text-[var(--text-muted)]">
                      <span>{chk.source}</span>
                      {chk.evidenceUrl && (
                        <a
                          href={chk.evidenceUrl}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                        >
                          {l.evidence}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-4">
            <div className="flex flex-wrap gap-2">
              <a
                href={data.core.links.solscan}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Solscan <ExternalLink className="h-3 w-3" />
              </a>
              <button
                type="button"
                onClick={() => exportTokenReportJson(envelope)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <Download className="h-3 w-3" />
                {l.exportJson}
              </button>
              <button
                type="button"
                onClick={() => exportTokenReportCsv(envelope)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <Download className="h-3 w-3" />
                {l.exportCsv}
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const summary = formatShareSummary(
                      envelope,
                      window.location.href,
                      lang === "ar"
                    );
                    await navigator.clipboard.writeText(summary);
                    setSharedCopied(true);
                    setTimeout(() => setSharedCopied(false), 1800);
                  } catch {
                    // Ignore clipboard permission errors
                  }
                }}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {sharedCopied ? <Check className="h-3 w-3 text-cyan-300" /> : <Share2 className="h-3 w-3" />}
                {sharedCopied ? l.shareCopied : l.shareSummary}
              </button>
              {data.core.links.dexscreener && (
                <a
                  href={data.core.links.dexscreener}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  DexScreener <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {data.core.links.rugcheck && (
                <a
                  href={data.core.links.rugcheck}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  RugCheck <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <p className="max-w-lg text-xs text-[var(--text-muted)]">{l.disclaimer}</p>
          </div>
        </div>
      )}
    </RadarShell>
  );
}
