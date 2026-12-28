"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { GitCompareArrows, Plus, Trash2 } from "lucide-react";
import RadarShell, { useRadarLang } from "@/components/RadarShell";
import TokenSearchAutocomplete from "@/components/TokenSearchAutocomplete";
import { t5 } from "@/lib/i18n";
import { formatCompactUsd } from "@/lib/radar/format";
import type { ApiEnvelope, TokenAnalysisResult } from "@/lib/radar/types";

interface CompareEntry {
  address: string;
  ok: boolean;
  fetchedAt: string;
  data: TokenAnalysisResult | null;
}

const DEFAULT_COMPARE = [
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  "So11111111111111111111111111111111111111112",
];

function fmtUsd(val: number | null | undefined) {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  if (val < 0.001) return `$${val.toFixed(8)}`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export default function ComparePageClient() {
  const [lang, setLang] = useRadarLang();
  const [addresses, setAddresses] = useState<string[]>(DEFAULT_COMPARE);
  const [newAddr, setNewAddr] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<CompareEntry[]>([]);

  const l = {
    section: t5(lang, { en: "Compare Tokens", ar: "مقارنة العملات", zh: "代币对比", es: "Comparar tokens", ru: "Сравнение токенов" }),
    title: t5(lang, { en: "Token Comparison (2–5 Tokens)", ar: "مقارنة العملات (2 إلى 5)", zh: "代币对比（2–5 个）", es: "Comparación de tokens (2–5)", ru: "Сравнение токенов (2–5)" }),
    subtitle: t5(lang, {
      en: "Objective side-by-side comparison. Never picks an investment winner.",
      ar: "مقارنة موضوعية جنباً إلى جنب دون ترشيح عملة كأفضل استثمار.",
      zh: "客观的并排对比，绝不推荐任何所谓“最佳投资”。",
      es: "Comparación objetiva lado a lado. Nunca elige un ganador de inversión.",
      ru: "Объективное сравнение рядом. Не выбирает «лучшую инвестицию».",
    }),
    compare: t5(lang, { en: "Compare", ar: "مقارنة الآن", zh: "立即对比", es: "Comparar", ru: "Сравнить" }),
    comparing: t5(lang, { en: "Comparing...", ar: "جارٍ المقارنة...", zh: "对比中...", es: "Comparando...", ru: "Сравнение..." }),
    add: t5(lang, { en: "Add", ar: "إضافة", zh: "添加", es: "Añadir", ru: "Добавить" }),
    placeholder: t5(lang, { en: "Paste Solana Mint address...", ar: "الصق عنوان Mint على Solana...", zh: "粘贴 Solana Mint 地址...", es: "Pega la dirección Mint de Solana...", ru: "Вставьте Mint-адрес Solana..." }),
    removeAria: t5(lang, { en: "Remove token", ar: "إزالة العملة", zh: "移除代币", es: "Eliminar token", ru: "Удалить токен" }),
    invalidAddr: t5(lang, { en: "Invalid Solana address format.", ar: "عنوان Solana غير صالح.", zh: "Solana 地址格式无效。", es: "Formato de dirección de Solana no válido.", ru: "Неверный формат адреса Solana." }),
    maxFive: t5(lang, { en: "Maximum 5 tokens can be compared.", ar: "الحد الأقصى 5 عملات للمقارنة.", zh: "最多可对比 5 个代币。", es: "Se pueden comparar como máximo 5 tokens.", ru: "Можно сравнить максимум 5 токенов." }),
    minTwo: t5(lang, { en: "Add at least 2 tokens to compare.", ar: "أضف عملتين على الأقل.", zh: "请至少添加 2 个代币进行对比。", es: "Añade al menos 2 tokens para comparar.", ru: "Добавьте минимум 2 токена для сравнения." }),
    failed: t5(lang, { en: "Comparison failed.", ar: "تعذرت المقارنة.", zh: "对比失败。", es: "La comparación falló.", ru: "Не удалось выполнить сравнение." }),
    metric: t5(lang, { en: "Metric", ar: "المقياس", zh: "指标", es: "Métrica", ru: "Показатель" }),
    price: t5(lang, { en: "Price", ar: "السعر", zh: "价格", es: "Precio", ru: "Цена" }),
    marketCap: t5(lang, { en: "Market Cap", ar: "القيمة السوقية", zh: "市值", es: "Cap. mercado", ru: "Капитализация" }),
    fdv: t5(lang, { en: "FDV", ar: "القيمة المخففة (FDV)", zh: "FDV", es: "FDV", ru: "FDV" }),
    liquidity: t5(lang, { en: "Liquidity", ar: "السيولة", zh: "流动性", es: "Liquidez", ru: "Ликвидность" }),
    vol24h: t5(lang, { en: "24h Volume", ar: "حجم 24س", zh: "24小时成交量", es: "Volumen 24h", ru: "Объем 24ч" }),
    supply: t5(lang, { en: "Supply", ar: "إجمالي المعروض", zh: "供应量", es: "Suministro", ru: "Предложение" }),
    mintAuth: t5(lang, { en: "Mint Authority", ar: "صلاحية الإصدار (Mint)", zh: "铸造权限 (Mint)", es: "Autoridad Mint", ru: "Mint Authority" }),
    freezeAuth: t5(lang, { en: "Freeze Authority", ar: "صلاحية التجميد (Freeze)", zh: "冻结权限 (Freeze)", es: "Autoridad Freeze", ru: "Freeze Authority" }),
    riskScore: t5(lang, { en: "Risk Score", ar: "مؤشر المخاطر", zh: "风险评分", es: "Puntuación de riesgo", ru: "Оценка риска" }),
    coverage: t5(lang, { en: "Data Coverage", ar: "تغطية البيانات", zh: "数据覆盖率", es: "Cobertura de datos", ru: "Покрытие данных" }),
    insufficient: t5(lang, { en: "Insufficient", ar: "غير كافٍ", zh: "数据不足", es: "Insuficiente", ru: "Недостаточно" }),
    revoked: t5(lang, { en: "Revoked", ar: "ملغاة", zh: "已撤销", es: "Revocada", ru: "Отозвано" }),
    active: t5(lang, { en: "Active", ar: "نشطة", zh: "活跃", es: "Activa", ru: "Активно" }),
    unknown: t5(lang, { en: "Unknown", ar: "غير معروفة", zh: "未知", es: "Desconocida", ru: "Неизвестно" }),
  };

  function authLabel(state?: string) {
    if (!state) return "—";
    if (state === "revoked") return l.revoked;
    if (state === "active") return l.active;
    return l.unknown;
  }

  function addAddress() {
    const cleaned = newAddr.trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleaned)) {
      setError(l.invalidAddr);
      return;
    }
    if (addresses.includes(cleaned)) return;
    if (addresses.length >= 5) {
      setError(l.maxFive);
      return;
    }
    setAddresses([...addresses, cleaned]);
    setNewAddr("");
    setError(null);
  }

  async function runCompare(e: FormEvent) {
    e.preventDefault();
    if (addresses.length < 2) {
      setError(l.minTwo);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(
        `/api/v1/compare?chain=solana&addresses=${encodeURIComponent(addresses.join(","))}`
      );
      const env = (await r.json()) as ApiEnvelope<CompareEntry[]>;
      if (!env.ok || !env.data) {
        setError(env.errors?.[0]?.message || l.failed);
        setItems([]);
      } else {
        setItems(env.data);
      }
    } catch {
      setError(l.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <RadarShell lang={lang} onChangeLang={setLang} sectionTitle={l.section}>
      <div className="space-y-6">
        <form onSubmit={runCompare} className="card-surface space-y-4 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">{l.title}</h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{l.subtitle}</p>
            </div>
            <button type="submit" disabled={loading} className="btn-primary text-xs">
              <GitCompareArrows className="h-4 w-4" />
              {loading ? l.comparing : l.compare}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {addresses.map((addr) => (
              <span
                key={addr}
                className="font-mono-num inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070b16] px-2.5 py-1 text-xs text-slate-200"
              >
                {addr.slice(0, 6)}…{addr.slice(-4)}
                <button
                  type="button"
                  onClick={() => setAddresses(addresses.filter((a) => a !== addr))}
                  aria-label={l.removeAria}
                  className="text-slate-400 hover:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-start gap-2">
            <TokenSearchAutocomplete
              lang={lang}
              chain="solana"
              initialValue={newAddr}
              onInputChange={(val) => setNewAddr(val)}
              placeholder={l.placeholder}
              onSelect={(hit) => {
                if (addresses.includes(hit.address)) return;
                if (addresses.length >= 5) {
                  setError(l.maxFive);
                  return;
                }
                setAddresses([...addresses, hit.address]);
                setNewAddr("");
                setError(null);
              }}
            />
            <button type="button" onClick={addAddress} className="btn-secondary mt-1 shrink-0 px-3 py-2.5 text-xs">
              <Plus className="h-3.5 w-3.5" />
              {l.add}
            </button>
          </div>

          {error && <p className="text-xs text-rose-300">{error}</p>}
        </form>

        {items.length > 0 && (
          <div className="card-surface overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-start text-xs">
                <thead className="border-b border-slate-800/80 bg-[#080d19] text-[var(--text-muted)]">
                  <tr>
                    <th className="px-4 py-3 text-start">{l.metric}</th>
                    {items.map((it) => (
                      <th key={it.address} className="px-4 py-3 text-end text-white">
                        <Link
                          href={`/token/solana/${encodeURIComponent(it.address)}`}
                          className="hover:text-cyan-300"
                        >
                          {it.data?.market?.symbol
                            ? `$${it.data.market.symbol}`
                            : `${it.address.slice(0, 6)}…`}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {[
                    { label: l.price, fn: (x: CompareEntry) => formatCompactUsd(x.data?.market?.priceUsd) },
                    { label: l.marketCap, fn: (x: CompareEntry) => formatCompactUsd(x.data?.market?.marketCap) },
                    { label: l.fdv, fn: (x: CompareEntry) => formatCompactUsd(x.data?.market?.fdv) },
                    { label: l.liquidity, fn: (x: CompareEntry) => formatCompactUsd(x.data?.market?.liquidityUsd) },
                    { label: l.vol24h, fn: (x: CompareEntry) => formatCompactUsd(x.data?.market?.volume24hUsd) },
                    { label: l.supply, fn: (x: CompareEntry) => x.data?.core.totalSupplyFormatted ?? "—" },
                    { label: l.mintAuth, fn: (x: CompareEntry) => authLabel(x.data?.core.mintAuthorityState) },
                    { label: l.freezeAuth, fn: (x: CompareEntry) => authLabel(x.data?.core.freezeAuthorityState) },
                    {
                      label: l.riskScore,
                      fn: (x: CompareEntry) =>
                        x.data?.risk.score != null ? `${x.data.risk.score}/100` : l.insufficient,
                    },
                    {
                      label: l.coverage,
                      fn: (x: CompareEntry) =>
                        x.data ? `${Math.round(x.data.risk.dataCoverage * 100)}%` : "—",
                    },
                  ].map((row) => (
                    <tr key={row.label}>
                      <td className="px-4 py-3 text-[var(--text-muted)]">{row.label}</td>
                      {items.map((it) => (
                        <td key={it.address} className="font-mono-num px-4 py-3 text-end text-slate-100">
                          {row.fn(it)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </RadarShell>
  );
}
