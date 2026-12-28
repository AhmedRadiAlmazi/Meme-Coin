"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, Users } from "lucide-react";
import type { HolderSnapshot } from "@/lib/radar/onchain-intel";
import type { ApiEnvelope } from "@/lib/radar/types";
import { t5, type Lang } from "@/lib/i18n";

export default function TokenHoldersPanel({
  chain,
  address,
  lang,
}: {
  chain: string;
  address: string;
  lang: Lang;
}) {
  const [loading, setLoading] = useState(true);
  const [envelope, setEnvelope] = useState<ApiEnvelope<HolderSnapshot> | null>(null);

  const l = {
    title: t5(lang, {
      en: "Top 20 Token Accounts",
      ar: "أكبر 20 حساب توكن (Token Accounts)",
      zh: "前 20 大代币账户",
      es: "Top 20 cuentas de token",
      ru: "Топ-20 токен-аккаунтов",
    }),
    loading: t5(lang, {
      en: "Loading top token accounts...",
      ar: "جارٍ جلب أكبر حسابات التوكن...",
      zh: "正在加载前排代币账户...",
      es: "Cargando las principales cuentas...",
      ru: "Загрузка крупнейших токен-аккаунтов...",
    }),
    unavailable: t5(lang, {
      en: "Holder data is currently unavailable.",
      ar: "بيانات الحاملين غير متوفرة حالياً.",
      zh: "暂无法获取持币数据。",
      es: "Los datos de poseedores no están disponibles actualmente.",
      ru: "Данные о держателях временно недоступны.",
    }),
    top1: t5(lang, { en: "Top 1 Account", ar: "أكبر حساب", zh: "第 1 大账户", es: "Cuenta Top 1", ru: "Топ-1 аккаунт" }),
    top10: t5(lang, { en: "Top 10 Accounts", ar: "أكبر 10 حسابات", zh: "前 10 大账户", es: "Top 10 cuentas", ru: "Топ-10 аккаунтов" }),
    top20: t5(lang, { en: "Top 20 Accounts", ar: "أكبر 20 حساباً", zh: "前 20 大账户", es: "Top 20 cuentas", ru: "Топ-20 аккаунтов" }),
    note: t5(lang, {
      en: "Important: These are the largest Token Accounts, not necessarily unique owner wallets, and may include liquidity pools, burn addresses, or program accounts.",
      ar: "ملاحظة مهمة: هذه أكبر حسابات التوكن (Token Accounts) وليست بالضرورة محافظ مالكين فريدين، وقد تشمل مجمعات السيولة أو عناوين الحرق أو حسابات البرامج.",
      zh: "重要提示：这些是最大的代币账户（Token Accounts），不一定代表独立所有者钱包，可能包含流动性池、销毁地址或程序账户。",
      es: "Importante: Estas son las mayores cuentas de token, no necesariamente wallets únicas, y pueden incluir pools de liquidez, direcciones de quema o cuentas de programa.",
      ru: "Важно: это крупнейшие токен-аккаунты, а не обязательно уникальные кошельки; среди них могут быть пулы ликвидности, адреса сжигания или программные аккаунты.",
    }),
    colAccount: t5(lang, { en: "Token Account", ar: "حساب التوكن", zh: "代币账户", es: "Cuenta de token", ru: "Токен-аккаунт" }),
    colAmount: t5(lang, { en: "Amount", ar: "الكمية", zh: "数量", es: "Cantidad", ru: "Количество" }),
    colPct: t5(lang, { en: "% Supply", ar: "النسبة", zh: "占比", es: "% Suministro", ru: "% Эмиссии" }),
    colLink: t5(lang, { en: "Link", ar: "رابط", zh: "链接", es: "Enlace", ru: "Ссылка" }),
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(
      `/api/v1/token/${encodeURIComponent(chain)}/${encodeURIComponent(address)}/holders`
    )
      .then((r) => r.json())
      .then((env: ApiEnvelope<HolderSnapshot>) => {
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
    <div className="card-surface space-y-4 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Users className="h-4 w-4 text-cyan-400" />
          <span>{l.title}</span>
        </div>
        {data && (
          <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
            {data.source}
          </span>
        )}
      </div>

      {loading && (
        <p className="py-6 text-center text-xs text-slate-400">{l.loading}</p>
      )}

      {!loading && (!envelope?.ok || !data) && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{envelope?.errors?.[0]?.message || l.unavailable}</span>
        </div>
      )}

      {!loading && data && (
        <>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: l.top1, val: data.top1Pct },
              { label: l.top10, val: data.top10Pct },
              { label: l.top20, val: data.top20Pct },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-slate-800 bg-[#080d19] p-3">
                <div className="text-[11px] text-[var(--text-muted)]">{stat.label}</div>
                <div className="font-mono-num mt-0.5 text-lg font-bold text-white">
                  {stat.val !== null ? `${stat.val}%` : "—"}
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">{l.note}</p>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-start text-xs">
              <thead className="border-b border-slate-800 text-[var(--text-muted)]">
                <tr>
                  <th className="px-3 py-2 text-start">#</th>
                  <th className="px-3 py-2 text-start">{l.colAccount}</th>
                  <th className="px-3 py-2 text-end">{l.colAmount}</th>
                  <th className="px-3 py-2 text-end">{l.colPct}</th>
                  <th className="px-3 py-2 text-end">{l.colLink}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {data.entries.map((entry) => (
                  <tr key={entry.tokenAccount}>
                    <td className="font-mono-num px-3 py-2 text-slate-400">{entry.rank}</td>
                    <td className="font-mono-num px-3 py-2 text-slate-200">
                      {entry.tokenAccount.slice(0, 6)}…{entry.tokenAccount.slice(-6)}
                    </td>
                    <td className="font-mono-num px-3 py-2 text-end text-white">
                      {entry.amountUi.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-slate-800 sm:block">
                          <div
                            className="h-full rounded-full bg-cyan-400"
                            style={{ width: `${Math.min(100, entry.pctOfSupply ?? 0)}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-cyan-200">
                          {entry.pctOfSupply !== null ? `${entry.pctOfSupply}%` : "—"}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-end">
                      <a
                        href={entry.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                      >
                        Solscan <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
