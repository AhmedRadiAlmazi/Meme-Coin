"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, Copy, ExternalLink, Wallet } from "lucide-react";
import RadarShell, { useRadarLang } from "@/components/RadarShell";
import { t5 } from "@/lib/i18n";
import type { WalletOverview } from "@/lib/radar/onchain-intel";
import type { ApiEnvelope } from "@/lib/radar/types";

export default function WalletPageClient({
  chain,
  address,
}: {
  chain: string;
  address: string;
}) {
  const [lang, setLang] = useRadarLang();
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [envelope, setEnvelope] = useState<ApiEnvelope<WalletOverview> | null>(null);

  const l = {
    section: t5(lang, { en: "Wallet Intelligence", ar: "تحليل المحفظة", zh: "钱包分析", es: "Análisis de wallet", ru: "Анализ кошелька" }),
    badge: t5(lang, {
      en: "Public address view — no wallet connection",
      ar: "تحليل عنوان عام — بدون ربط محفظة",
      zh: "公共地址视图 — 无需连接钱包",
      es: "Vista de dirección pública — sin conectar wallet",
      ru: "Публичный адрес — без подключения кошелька",
    }),
    copy: t5(lang, { en: "Copy", ar: "نسخ", zh: "复制", es: "Copiar", ru: "Копировать" }),
    copied: t5(lang, { en: "Copied", ar: "تم النسخ", zh: "已复制", es: "Copiado", ru: "Скопировано" }),
    loading: t5(lang, { en: "Loading public wallet data...", ar: "جارٍ قراءة بيانات المحفظة...", zh: "正在加载公共钱包数据...", es: "Cargando datos públicos...", ru: "Загрузка данных кошелька..." }),
    failed: t5(lang, { en: "Unable to load wallet data right now.", ar: "تعذر تحميل بيانات المحفظة حالياً.", zh: "暂无法加载钱包数据。", es: "No se pudieron cargar los datos.", ru: "Не удалось загрузить данные кошелька." }),
    solBal: t5(lang, { en: "SOL Balance", ar: "رصيد SOL", zh: "SOL 余额", es: "Saldo SOL", ru: "Баланс SOL" }),
    splCount: t5(lang, { en: "SPL Token Accounts", ar: "عدد العملات (SPL)", zh: "SPL 代币账户", es: "Cuentas SPL", ru: "Аккаунты SPL" }),
    recentTxCount: t5(lang, { en: "Recent Transactions", ar: "أحدث المعاملات المرصودة", zh: "近期交易数", es: "Transacciones recientes", ru: "Последние транзакции" }),
    splTitle: t5(lang, { en: "SPL Token Balances", ar: "أرصدة SPL", zh: "SPL 代币余额", es: "Saldos de tokens SPL", ru: "Балансы SPL-токенов" }),
    mint: t5(lang, { en: "Mint", ar: "عنوان العملة (Mint)", zh: "Mint 地址", es: "Mint", ru: "Mint" }),
    amount: t5(lang, { en: "Amount", ar: "الرصيد", zh: "数量", es: "Cantidad", ru: "Количество" }),
    action: t5(lang, { en: "Action", ar: "إجراء", zh: "操作", es: "Acción", ru: "Действие" }),
    noSpl: t5(lang, { en: "No positive SPL token balances found.", ar: "لا توجد أرصدة SPL موجبة.", zh: "未找到正余额的 SPL 代币。", es: "No se encontraron saldos SPL positivos.", ru: "Положительные балансы SPL не найдены." }),
    analyze: t5(lang, { en: "Analyze", ar: "تحليل", zh: "分析", es: "Analizar", ru: "Анализ" }),
    recentTitle: t5(lang, { en: "Recent Transactions", ar: "أحدث المعاملات", zh: "近期交易", es: "Transacciones recientes", ru: "Последние транзакции" }),
    noTx: t5(lang, { en: "No recent transactions returned.", ar: "لا توجد معاملات مرصودة.", zh: "未返回近期交易。", es: "No se encontraron transacciones recientes.", ru: "Недавние транзакции не найдены." }),
    failedTx: t5(lang, { en: "Failed", ar: "فاشلة", zh: "失败", es: "Fallida", ru: "Ошибка" }),
    okTx: t5(lang, { en: "OK", ar: "ناجحة", zh: "成功", es: "OK", ru: "Успешно" }),
    limitsTitle: t5(lang, { en: "Analysis Limitations:", ar: "حدود التحليل:", zh: "分析限制：", es: "Limitaciones del análisis:", ru: "Ограничения анализа:" }),
    limits: t5(lang, {
      en: [
        "Historical PnL is not shown because cost-basis indexing requires paid APIs.",
        "Only standard SPL token program balances are shown (Token-2022 may require an additional query).",
        "Off-chain activity, unpriced assets, and fees are excluded.",
      ],
      ar: [
        "لا يتم عرض الأرباح والخسائر التاريخية (PnL) لأن حساب التكلفة الأصلية يتطلب فهرسة مدفوعة.",
        "تُعرض أرصدة برنامج SPL القياسي فقط (قد تتطلب عملات Token-2022 استعلاماً إضافياً).",
        "تُستثنى الأنشطة خارج السلسلة والأصول غير المسعّرة والرسوم.",
      ],
      zh: [
        "不显示历史盈亏 (PnL)，因为成本基础索引需要付费 API。",
        "仅显示标准 SPL 代币程序余额（Token-2022 可能需要额外查询）。",
        "不包括链下活动、未定价资产及手续费。",
      ],
      es: [
        "No se muestra PnL histórico porque el cálculo de coste requiere APIs de pago.",
        "Solo se muestran saldos del programa SPL estándar (Token-2022 puede requerir consulta adicional).",
        "Se excluyen actividades fuera de cadena, activos sin precio y comisiones.",
      ],
      ru: [
        "Исторический PnL не отображается, так как индексация стоимости требует платных API.",
        "Показаны только балансы стандартной программы SPL (Token-2022 может требовать отдельного запроса).",
        "Офчейн-активность, неоцененные активы и комиссии исключены.",
      ],
    }),
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/v1/wallet/${encodeURIComponent(chain)}/${encodeURIComponent(address)}`)
      .then((r) => r.json())
      .then((env: ApiEnvelope<WalletOverview>) => {
        if (active) setEnvelope(env);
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

  const data = envelope?.data ?? null;

  return (
    <RadarShell lang={lang} onChangeLang={setLang} sectionTitle={l.section}>
      <div className="space-y-6">
        <div className="card-surface rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                <Wallet className="h-3.5 w-3.5" />
                {l.badge}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <code className="font-mono-num break-all text-sm text-white">{address}</code>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(address);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1800);
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-200"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copied ? l.copied : l.copy}
                </button>
              </div>
            </div>
            <a
              href={`https://solscan.io/account/${encodeURIComponent(address)}${chain === "solana-devnet" ? "?cluster=devnet" : ""}`}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              Solscan <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {loading && (
          <div className="card-surface rounded-2xl p-8 text-center text-sm text-slate-400">
            {l.loading}
          </div>
        )}

        {!loading && (!envelope?.ok || !data) && (
          <div className="card-surface rounded-2xl border-amber-400/30 p-6 text-center text-sm text-amber-200">
            <AlertTriangle className="mx-auto mb-2 h-6 w-6" />
            {envelope?.errors?.[0]?.message || l.failed}
          </div>
        )}

        {!loading && data && (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="card-surface rounded-2xl p-5">
                <div className="text-xs text-[var(--text-muted)]">{l.solBal}</div>
                <div className="font-mono-num mt-1 text-2xl font-bold text-white">
                  {data.solBalance.toFixed(4)} SOL
                </div>
              </div>
              <div className="card-surface rounded-2xl p-5">
                <div className="text-xs text-[var(--text-muted)]">{l.splCount}</div>
                <div className="font-mono-num mt-1 text-2xl font-bold text-cyan-300">
                  {data.tokenBalances.length}
                </div>
              </div>
              <div className="card-surface rounded-2xl p-5">
                <div className="text-xs text-[var(--text-muted)]">{l.recentTxCount}</div>
                <div className="font-mono-num mt-1 text-2xl font-bold text-amber-300">
                  {data.recentTransactions.length}
                </div>
              </div>
            </div>

            <section className="card-surface overflow-hidden rounded-2xl">
              <div className="border-b border-slate-800/80 px-5 py-3 text-sm font-bold text-white">
                {l.splTitle}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-start text-xs">
                  <thead className="bg-[#080d19] text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-2.5 text-start">{l.mint}</th>
                      <th className="px-4 py-2.5 text-end">{l.amount}</th>
                      <th className="px-4 py-2.5 text-end">{l.action}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {data.tokenBalances.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-6 text-center text-slate-400">
                          {l.noSpl}
                        </td>
                      </tr>
                    ) : (
                      data.tokenBalances.map((tb) => (
                        <tr key={tb.tokenAccount}>
                          <td className="font-mono-num px-4 py-2.5 text-slate-200">
                            {tb.mint.slice(0, 8)}…{tb.mint.slice(-6)}
                          </td>
                          <td className="font-mono-num px-4 py-2.5 text-end text-white">
                            {tb.amountUi.toLocaleString("en-US", { maximumFractionDigits: 4 })}
                          </td>
                          <td className="px-4 py-2.5 text-end">
                            <Link
                              href={`/token/${encodeURIComponent(chain)}/${encodeURIComponent(tb.mint)}`}
                              className="text-cyan-300 hover:underline"
                            >
                              {l.analyze}
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="card-surface overflow-hidden rounded-2xl">
              <div className="border-b border-slate-800/80 px-5 py-3 text-sm font-bold text-white">
                {l.recentTitle}
              </div>
              <div className="divide-y divide-slate-800/60">
                {data.recentTransactions.length === 0 ? (
                  <p className="px-5 py-6 text-center text-xs text-slate-400">{l.noTx}</p>
                ) : (
                  data.recentTransactions.map((tx) => (
                    <div
                      key={tx.signature}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
                    >
                      <span className="font-mono-num text-slate-200">
                        {tx.signature.slice(0, 12)}…{tx.signature.slice(-8)}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className={tx.err ? "text-rose-400" : "text-emerald-400"}>
                          {tx.err ? l.failedTx : l.okTx}
                        </span>
                        <a
                          href={tx.explorerUrl}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                        >
                          Solscan <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <div className="rounded-xl border border-slate-700/80 bg-[#080d19] p-4 text-xs text-[var(--text-muted)]">
              <strong className="text-slate-200">{l.limitsTitle}</strong>
              <ul className="mt-1.5 list-disc space-y-1 ps-5">
                {l.limits.map((lim) => (
                  <li key={lim}>{lim}</li>
                ))}
              </ul>
            </div>
          </>
        )}
      </div>
    </RadarShell>
  );
}
