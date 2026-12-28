"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search, Wallet } from "lucide-react";
import RadarShell, { useRadarLang } from "@/components/RadarShell";
import { t5 } from "@/lib/i18n";

export default function WalletSearchClient({
  defaultChain = "solana",
}: {
  defaultChain?: "solana" | "solana-devnet";
}) {
  const [lang, setLang] = useRadarLang();
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [chain, setChain] = useState<"solana" | "solana-devnet">(defaultChain);
  const [error, setError] = useState<string | null>(null);

  const l = {
    section: t5(lang, { en: "Wallet Intelligence", ar: "تحليل المحافظ", zh: "钱包分析", es: "Análisis de wallets", ru: "Аналитика кошельков" }),
    badge: t5(lang, {
      en: "Read-Only — Zero Wallet Connection",
      ar: "قراءة فقط — بدون ربط محفظة",
      zh: "只读 — 无需连接钱包",
      es: "Solo lectura — Sin conectar wallet",
      ru: "Только чтение — без подключения кошелька",
    }),
    title: t5(lang, {
      en: "Solana Wallet Intelligence",
      ar: "تحليل محافظ Solana العامة",
      zh: "Solana 公共钱包分析",
      es: "Inteligencia de wallets de Solana",
      ru: "Аналитика публичных кошельков Solana",
    }),
    subtitle: t5(lang, {
      en: "Paste any public Solana address to inspect SOL balance, SPL token holdings, and recent transactions.",
      ar: "الصق أي عنوان محفظة عامة لعرض رصيد SOL وأرصدة عملات SPL وأحدث المعاملات.",
      zh: "粘贴任意 Solana 公共地址，查看 SOL 余额、SPL 代币持仓及近期交易。",
      es: "Pega cualquier dirección pública de Solana para ver el saldo de SOL, tokens SPL y transacciones recientes.",
      ru: "Вставьте любой публичный адрес Solana для просмотра баланса SOL, SPL-токенов и последних транзакций.",
    }),
    placeholder: t5(lang, {
      en: "Paste Solana wallet address...",
      ar: "الصق عنوان محفظة Solana...",
      zh: "粘贴 Solana 钱包地址...",
      es: "Pega la dirección de wallet de Solana...",
      ru: "Вставьте адрес кошелька Solana...",
    }),
    inspect: t5(lang, { en: "Inspect", ar: "تحليل المحفظة", zh: "分析钱包", es: "Inspeccionar", ru: "Проверить" }),
    invalid: t5(lang, {
      en: "Invalid Solana wallet address.",
      ar: "عنوان محفظة Solana غير صالح.",
      zh: "无效的 Solana 钱包地址。",
      es: "Dirección de wallet de Solana no válida.",
      ru: "Неверный адрес кошелька Solana.",
    }),
  };

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = address.trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleaned)) {
      setError(l.invalid);
      return;
    }
    setError(null);
    router.push(`/wallet/${chain}/${encodeURIComponent(cleaned)}`);
  }

  return (
    <RadarShell lang={lang} onChangeLang={setLang} sectionTitle={l.section}>
      <div className="mx-auto max-w-3xl space-y-6">
        <form onSubmit={handleSubmit} className="card-surface space-y-4 rounded-2xl p-6 sm:p-8">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-0.5 text-xs font-semibold text-cyan-300">
            <Wallet className="h-3.5 w-3.5" />
            {l.badge}
          </div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {l.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">{l.subtitle}</p>

          <div className="flex flex-col gap-3 sm:flex-row" dir="ltr">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={l.placeholder}
                className="font-mono-num w-full rounded-xl border border-slate-600/80 bg-[#070b16] py-3 pl-9 pr-3 text-sm text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:border-cyan-400"
              />
            </div>
            <div className="flex rounded-xl border border-slate-700 bg-[#070b16] p-1">
              {(["solana", "solana-devnet"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setChain(c)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    chain === c
                      ? "bg-cyan-400/20 text-cyan-200"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {c === "solana" ? "Mainnet" : "Devnet"}
                </button>
              ))}
            </div>
            <button type="submit" className="btn-primary shrink-0 text-xs">
              {l.inspect}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          {error && <p className="text-xs text-rose-300">{error}</p>}
        </form>
      </div>
    </RadarShell>
  );
}
