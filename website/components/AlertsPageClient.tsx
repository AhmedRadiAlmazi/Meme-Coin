"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Bell, CheckCircle2, Plus, RefreshCw, Trash2 } from "lucide-react";
import RadarShell, { useRadarLang } from "@/components/RadarShell";
import { t5 } from "@/lib/i18n";
import {
  evaluateAlertRule,
  loadAlerts,
  saveAlerts,
  type AlertCondition,
  type LocalAlertRule,
} from "@/lib/radar/alerts";
import type { ApiEnvelope, TokenAnalysisResult } from "@/lib/radar/types";

export default function AlertsPageClient() {
  const [lang, setLang] = useRadarLang();
  const [rules, setRules] = useState<LocalAlertRule[]>([]);
  const [address, setAddress] = useState("");
  const [condition, setCondition] = useState<AlertCondition>("price_below");
  const [threshold, setThreshold] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const l = {
    section: t5(lang, { en: "Local Alerts", ar: "التنبيهات المحلية", zh: "本地提醒", es: "Alertas locales", ru: "Локальные оповещения" }),
    title: t5(lang, { en: "Local Browser Alerts", ar: "التنبيهات المحلية (داخل المتصفح)", zh: "本地浏览器提醒", es: "Alertas locales del navegador", ru: "Локальные оповещения браузера" }),
    subtitle: t5(lang, {
      en: "Stored locally in localStorage and checked on demand to respect free-tier quotas.",
      ar: "تُحفظ التنبيهات محلياً في متصفحك (localStorage) وتُفحص عند الطلب لحماية الحصة المجانية.",
      zh: "本地存储在 localStorage 中，并按需检查以节省免费额度。",
      es: "Guardadas localmente en localStorage y comprobadas bajo demanda para respetar las cuotas gratuitas.",
      ru: "Хранятся локально в localStorage и проверяются по запросу для экономии бесплатных лимитов.",
    }),
    checkNow: t5(lang, { en: "Check Alerts Now", ar: "فحص التنبيهات الآن", zh: "立即检查提醒", es: "Comprobar ahora", ru: "Проверить сейчас" }),
    placeholder: t5(lang, { en: "Solana Mint address...", ar: "عنوان Mint على Solana...", zh: "Solana Mint 地址...", es: "Dirección Mint de Solana...", ru: "Mint-адрес Solana..." }),
    usdPlaceholder: t5(lang, { en: "USD value", ar: "القيمة بالدولار", zh: "USD 数值", es: "Valor USD", ru: "Значение USD" }),
    addAlert: t5(lang, { en: "Add Alert", ar: "إضافة تنبيه", zh: "添加提醒", es: "Añadir alerta", ru: "Добавить" }),
    invalidAddr: t5(lang, { en: "Invalid Solana address.", ar: "عنوان Solana غير صالح.", zh: "无效的 Solana 地址。", es: "Dirección de Solana no válida.", ru: "Неверный адрес Solana." }),
    invalidThreshold: t5(lang, { en: "Enter a valid threshold > 0.", ar: "أدخل قيمة حد صالحة أكبر من صفر.", zh: "请输入大于 0 的有效阈值。", es: "Introduce un umbral válido > 0.", ru: "Введите корректное значение > 0." }),
    empty: t5(lang, { en: "No local alerts configured yet.", ar: "لا توجد تنبيهات محلية بعد.", zh: "尚未配置任何本地提醒。", es: "Aún no hay alertas locales configuradas.", ru: "Локальные оповещения еще не настроены." }),
    bgNote: t5(lang, {
      en: "Note: Local alerts are checked manually on demand when you click Check Alerts Now. Background push notifications are not active on the free tier.",
      ar: "تنويه: التنبيهات المحلية تُفحص عند الطلب فقط عند الضغط على «فحص التنبيهات الآن»، ولا تعمل في الخلفية تلقائياً.",
      zh: "提示：本地提醒仅在您点击“立即检查提醒”时按需检查，暂不支持后台自动推送。",
      es: "Nota: Las alertas locales se comprueban manualmente bajo demanda al pulsar Comprobar ahora. No se ejecutan en segundo plano.",
      ru: "Примечание: локальные оповещения проверяются вручную по нажатию «Проверить сейчас» и не работают в фоновом режиме.",
    }),
    lastCheck: t5(lang, { en: "Last check", ar: "آخر قراءة", zh: "上次检查", es: "Última comprobación", ru: "Последняя проверка" }),
    notChecked: t5(lang, { en: "Not checked yet", ar: "لم يُفحص بعد", zh: "尚未检查", es: "Sin comprobar", ru: "Еще не проверялось" }),
    on: t5(lang, { en: "On", ar: "مفعّل", zh: "开启", es: "Activa", ru: "Вкл" }),
    off: t5(lang, { en: "Off", ar: "متوقف", zh: "关闭", es: "Inactiva", ru: "Выкл" }),
    deleteAria: t5(lang, { en: "Delete alert", ar: "حذف التنبيه", zh: "删除提醒", es: "Eliminar alerta", ru: "Удалить оповещение" }),
    priceBelowShort: t5(lang, { en: "Price ≤", ar: "السعر ≤", zh: "价格 ≤", es: "Precio ≤", ru: "Цена ≤" }),
    priceAboveShort: t5(lang, { en: "Price ≥", ar: "السعر ≥", zh: "价格 ≥", es: "Precio ≥", ru: "Цена ≥" }),
    liqBelowShort: t5(lang, { en: "Liquidity ≤", ar: "السيولة ≤", zh: "流动性 ≤", es: "Liquidez ≤", ru: "Ликвидность ≤" }),
    priceBelowFull: t5(lang, { en: "Price ≤ ($)", ar: "السعر أقل من أو يساوي ($)", zh: "价格 ≤ ($)", es: "Precio ≤ ($)", ru: "Цена ≤ ($)" }),
    priceAboveFull: t5(lang, { en: "Price ≥ ($)", ar: "السعر أعلى من أو يساوي ($)", zh: "价格 ≥ ($)", es: "Precio ≥ ($)", ru: "Цена ≥ ($)" }),
    liqBelowFull: t5(lang, { en: "Liquidity ≤ ($)", ar: "السيولة أقل من أو تساوي ($)", zh: "流动性 ≤ ($)", es: "Liquidez ≤ ($)", ru: "Ликвидность ≤ ($)" }),
  };

  useEffect(() => {
    setRules(loadAlerts());
  }, []);

  function update(next: LocalAlertRule[]) {
    setRules(next);
    saveAlerts(next);
  }

  function addRule(e: FormEvent) {
    e.preventDefault();
    const cleaned = address.trim();
    const val = Number(threshold);
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleaned)) {
      setError(l.invalidAddr);
      return;
    }
    if (!Number.isFinite(val) || val <= 0) {
      setError(l.invalidThreshold);
      return;
    }
    const rule: LocalAlertRule = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      chain: "solana",
      address: cleaned,
      condition,
      threshold: val,
      enabled: true,
      triggered: false,
      lastCheckedAt: null,
      lastObservedValue: null,
      createdAt: new Date().toISOString(),
    };
    update([rule, ...rules]);
    setAddress("");
    setThreshold("");
    setError(null);
  }

  async function checkAll() {
    if (rules.length === 0) return;
    setChecking(true);
    try {
      const updated = await Promise.all(
        rules.map(async (r) => {
          if (!r.enabled) return r;
          try {
            const res = await fetch(
              `/api/v1/token/${encodeURIComponent(r.chain)}/${encodeURIComponent(r.address)}`
            );
            const env = (await res.json()) as ApiEnvelope<TokenAnalysisResult>;
            const price = env.data?.market?.priceUsd ?? null;
            const liq = env.data?.market?.liquidityUsd ?? null;
            const evalRes = evaluateAlertRule(r, price, liq);
            return {
              ...r,
              symbol: env.data?.market?.symbol ?? r.symbol,
              triggered: evalRes.triggered,
              lastObservedValue: evalRes.observed,
              lastCheckedAt: new Date().toISOString(),
            };
          } catch {
            return r;
          }
        })
      );
      update(updated);
    } finally {
      setChecking(false);
    }
  }

  const condLabel = (c: AlertCondition) => {
    if (c === "price_above") return l.priceAboveFull;
    if (c === "price_below") return l.priceBelowFull;
    return l.liqBelowFull;
  };

  return (
    <RadarShell lang={lang} onChangeLang={setLang} sectionTitle={l.section}>
      <div className="space-y-6">
        <form onSubmit={addRule} className="card-surface space-y-4 rounded-2xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">{l.title}</h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{l.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={checkAll}
              disabled={checking || rules.length === 0}
              className="btn-secondary px-3 py-2 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
              {l.checkNow}
            </button>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-4" dir="ltr">
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={l.placeholder}
              className="font-mono-num rounded-lg border border-slate-700 bg-[#070b16] px-3 py-2 text-xs text-slate-100 placeholder:font-sans placeholder:text-slate-400 sm:col-span-2"
            />
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as AlertCondition)}
              className="rounded-lg border border-slate-700 bg-[#070b16] px-3 py-2 text-xs text-slate-100"
            >
              <option value="price_below">{l.priceBelowShort}</option>
              <option value="price_above">{l.priceAboveShort}</option>
              <option value="liquidity_below">{l.liqBelowShort}</option>
            </select>
            <input
              type="number"
              step="any"
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              placeholder={l.usdPlaceholder}
              className="font-mono-num rounded-lg border border-slate-700 bg-[#070b16] px-3 py-2 text-xs text-slate-100 placeholder:font-sans placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {error ? <p className="text-xs text-rose-300">{error}</p> : <span />}
            <button type="submit" className="btn-primary px-4 py-2 text-xs">
              <Plus className="h-3.5 w-3.5" />
              {l.addAlert}
            </button>
          </div>
          <p className="rounded-lg border border-slate-800 bg-[#080d19] px-3 py-2 text-[11px] text-[var(--text-muted)]">
            {l.bgNote}
          </p>
        </form>

        <div className="space-y-3">
          {rules.length === 0 ? (
            <div className="card-surface rounded-2xl border-dashed border-slate-700 p-10 text-center">
              <Bell className="mx-auto h-7 w-7 text-cyan-300/70" />
              <p className="mt-2 text-sm text-[var(--text-secondary)]">{l.empty}</p>
            </div>
          ) : (
            rules.map((r) => (
              <div
                key={r.id}
                className={`card-surface flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 ${
                  r.triggered ? "border-amber-400/50 bg-amber-500/10" : ""
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    {r.triggered && <CheckCircle2 className="h-4 w-4 text-amber-300" />}
                    <span>{r.symbol ? `$${r.symbol}` : `${r.address.slice(0, 6)}…${r.address.slice(-4)}`}</span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-normal text-cyan-200">
                      {condLabel(r.condition)} {r.threshold}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {r.lastCheckedAt
                      ? `${l.lastCheck}: ${r.lastObservedValue ?? "—"}`
                      : l.notChecked}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      update(rules.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))
                    }
                    className={`rounded-lg border px-2.5 py-1 text-xs ${
                      r.enabled
                        ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                        : "border-slate-700 text-slate-400"
                    }`}
                  >
                    {r.enabled ? l.on : l.off}
                  </button>
                  <button
                    type="button"
                    onClick={() => update(rules.filter((x) => x.id !== r.id))}
                    className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:border-rose-400/50 hover:text-rose-400"
                    aria-label={l.deleteAria}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </RadarShell>
  );
}
