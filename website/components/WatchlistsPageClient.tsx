"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Download, Plus, Star, Trash2 } from "lucide-react";
import RadarShell, { useRadarLang } from "@/components/RadarShell";
import TokenTicker from "@/components/TokenTicker";
import { t5 } from "@/lib/i18n";
import { formatPriceUsd } from "@/lib/radar/format";
import type { ApiEnvelope, TokenAnalysisResult } from "@/lib/radar/types";
import {
  loadWatchlists,
  saveWatchlists,
  type WatchlistGroup,
} from "@/lib/radar/watchlists";

export default function WatchlistsPageClient() {
  const [lang, setLang] = useRadarLang();
  const [groups, setGroups] = useState<WatchlistGroup[]>([]);
  const [prices, setPrices] = useState<Record<string, number | null>>({});
  const [newMint, setNewMint] = useState("");
  const [error, setError] = useState<string | null>(null);

  const l = {
    section: t5(lang, { en: "Watchlists", ar: "قوائم المراقبة", zh: "自选列表", es: "Listas de seguimiento", ru: "Избранное" }),
    title: t5(lang, { en: "Local Watchlists", ar: "قوائم المراقبة المحلية", zh: "本地自选列表", es: "Listas locales", ru: "Локальные списки" }),
    subtitle: t5(lang, {
      en: "Stored locally in your browser (localStorage). Zero login required.",
      ar: "تُحفظ محلياً في متصفحك (localStorage) بدون تسجيل دخول وبتكلفة صفرية.",
      zh: "本地保存在您的浏览器中（localStorage），无需登录。",
      es: "Guardado localmente en tu navegador (localStorage). Sin inicio de sesión.",
      ru: "Хранится локально в браузере (localStorage). Вход не требуется.",
    }),
    exportJson: t5(lang, { en: "Export JSON", ar: "تصدير JSON", zh: "导出 JSON", es: "Exportar JSON", ru: "Экспорт JSON" }),
    placeholder: t5(lang, {
      en: "Paste Solana Mint address to watch...",
      ar: "الصق عنوان Mint على Solana للمراقبة...",
      zh: "粘贴要关注的 Solana Mint 地址...",
      es: "Pega la dirección Mint de Solana...",
      ru: "Вставьте Mint-адрес Solana...",
    }),
    add: t5(lang, { en: "Add", ar: "إضافة", zh: "添加", es: "Añadir", ru: "Добавить" }),
    invalid: t5(lang, {
      en: "Invalid Solana mint address.",
      ar: "عنوان Solana غير صالح.",
      zh: "无效的 Solana Mint 地址。",
      es: "Dirección Mint de Solana no válida.",
      ru: "Неверный Mint-адрес Solana.",
    }),
    empty: t5(lang, {
      en: "Your watchlist is empty. Add a mint address or click Watchlist on any token page.",
      ar: "قائمة المراقبة فارغة حالياً. أضف عنوان عملة أو اضغط نجمة المراقبة من صفحة أي عملة.",
      zh: "您的自选列表为空。在上方添加 Mint 地址或在任意代币页面点击收藏。",
      es: "Tu lista está vacía. Añade una dirección Mint o pulsa Seguimiento en cualquier token.",
      ru: "Список пуст. Добавьте Mint-адрес или нажмите «В избранное» на странице токена.",
    }),
    analyze: t5(lang, { en: "Analyze", ar: "تحليل", zh: "分析", es: "Analizar", ru: "Анализ" }),
    removeAria: t5(lang, { en: "Remove from watchlist", ar: "إزالة من المراقبة", zh: "从自选中移除", es: "Eliminar de la lista", ru: "Удалить из избранного" }),
  };

  useEffect(() => {
    const loaded = loadWatchlists();
    setGroups(loaded);

    // Auto-resolve missing token names/symbols (including Pair Addresses!) and cache locally
    const missing = loaded.flatMap((g) => g.items).filter((i) => !i.symbol && !i.name);
    if (missing.length === 0) return;

    let active = true;
    const uniqueMissing = Array.from(
      new Map(missing.map((m) => [`${m.chain}:${m.address}`, m])).values()
    ).slice(0, 10);

    Promise.all(
      uniqueMissing.map(async (entry) => {
        try {
          const r = await fetch(
            `/api/v1/token/${encodeURIComponent(entry.chain)}/${encodeURIComponent(entry.address)}`
          );
          const env = (await r.json()) as ApiEnvelope<TokenAnalysisResult>;
          if (!env.ok || !env.data) return null;
          return {
            key: `${entry.chain}:${entry.address}`,
            address: entry.address,
            chain: entry.chain,
            symbol: env.data.market?.symbol ?? null,
            name: env.data.market?.name ?? null,
            priceUsd: env.data.market?.priceUsd ?? null,
          };
        } catch {
          return null;
        }
      })
    ).then((resolved) => {
      if (!active) return;
      const map = new Map(resolved.filter((x): x is NonNullable<typeof x> => x !== null).map((x) => [x.key, x]));
      if (map.size === 0) return;

      const nextPrices: Record<string, number | null> = {};
      const updated = loaded.map((g) => ({
        ...g,
        items: g.items.map((item) => {
          const k = `${item.chain}:${item.address}`;
          const info = map.get(k);
          if (!info) return item;
          nextPrices[k] = info.priceUsd;
          return {
            ...item,
            symbol: info.symbol ?? item.symbol,
            name: info.name ?? item.name,
          };
        }),
      }));
      setPrices((prev) => ({ ...prev, ...nextPrices }));
      setGroups(updated);
      saveWatchlists(updated);
    });

    return () => {
      active = false;
    };
  }, []);

  function update(next: WatchlistGroup[]) {
    setGroups(next);
    saveWatchlists(next);
  }

  function addToken(groupId: string) {
    const cleaned = newMint.trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleaned)) {
      setError(l.invalid);
      return;
    }
    const next = groups.map((g) => {
      if (g.id !== groupId) return g;
      if (g.items.some((i) => i.address === cleaned)) return g;
      return {
        ...g,
        items: [
          {
            chain: "solana" as const,
            address: cleaned,
            addedAt: new Date().toISOString(),
          },
          ...g.items,
        ],
      };
    });
    update(next);
    setNewMint("");
    setError(null);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(groups, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "falqo-radar-watchlists.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const primary = groups[0];

  return (
    <RadarShell lang={lang} onChangeLang={setLang} sectionTitle={l.section}>
      <div className="space-y-6">
        <div className="card-surface rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-white">{l.title}</h1>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{l.subtitle}</p>
            </div>
            <button type="button" onClick={exportJson} className="btn-secondary px-3 py-2 text-xs">
              <Download className="h-3.5 w-3.5" />
              {l.exportJson}
            </button>
          </div>

          {primary && (
            <div className="mt-4 flex gap-2" dir="ltr">
              <input
                type="text"
                value={newMint}
                onChange={(e) => setNewMint(e.target.value)}
                placeholder={l.placeholder}
                className="font-mono-num flex-1 rounded-lg border border-slate-700 bg-[#070b16] px-3 py-2 text-xs text-slate-100 placeholder:font-sans placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => addToken(primary.id)}
                className="btn-primary px-3 py-2 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                {l.add}
              </button>
            </div>
          )}
          {error && <p className="mt-2 text-xs text-rose-300">{error}</p>}
        </div>

        <div className="space-y-3">
          {!primary || primary.items.length === 0 ? (
            <div className="card-surface rounded-2xl border-dashed border-slate-700 p-10 text-center">
              <Star className="mx-auto h-7 w-7 text-amber-300/70" />
              <p className="mt-2 text-sm text-[var(--text-secondary)]">{l.empty}</p>
            </div>
          ) : (
            primary.items.map((item) => (
              <div
                key={`${item.chain}:${item.address}`}
                className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-white">
                    {item.symbol && <TokenTicker symbol={item.symbol} className="text-amber-300" />}
                    <span>
                      {item.name || (!item.symbol ? item.address.slice(0, 8) : "")}
                    </span>
                    {prices[`${item.chain}:${item.address}`] != null && (
                      <span className="font-mono-num text-xs font-normal text-cyan-300">
                        {formatPriceUsd(prices[`${item.chain}:${item.address}`])}
                      </span>
                    )}
                  </div>
                  <div className="font-mono-num text-xs text-[var(--text-muted)]">
                    {item.address}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/token/${encodeURIComponent(item.chain)}/${encodeURIComponent(item.address)}`}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    {l.analyze}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      update(
                        groups.map((g) =>
                          g.id !== primary.id
                            ? g
                            : {
                                ...g,
                                items: g.items.filter((i) => i.address !== item.address),
                              }
                        )
                      )
                    }
                    className="rounded-lg border border-slate-700 p-2 text-slate-400 hover:border-rose-400/50 hover:text-rose-400"
                    aria-label={l.removeAria}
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
