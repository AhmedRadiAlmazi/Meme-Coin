"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, Search, X } from "lucide-react";
import { t5, type Lang } from "@/lib/i18n";
import { formatCompactUsd } from "@/lib/radar/format";
import type { ApiEnvelope, SearchTokenHit } from "@/lib/radar/types";

export default function TokenSearchAutocomplete({
  lang,
  chain = "solana",
  placeholder,
  onSelect,
  initialValue = "",
  onInputChange,
}: {
  lang: Lang;
  chain?: "solana" | "solana-devnet";
  placeholder?: string;
  onSelect: (hit: { address: string; symbol?: string | null; name?: string | null }) => void;
  initialValue?: string;
  onInputChange?: (val: string) => void;
}) {
  const [query, setQuery] = useState(initialValue);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hits, setHits] = useState<SearchTokenHit[]>([]);
  const [copiedAddr, setCopiedAddr] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const l = {
    placeholder:
      placeholder ??
      t5(lang, {
        en: "Search by token name, symbol (SOL, USDC, BONK) or mint address...",
        ar: "ابحث باسم العملة أو الرمز (SOL, USDC, BONK) أو عنوان العقد...",
        zh: "按代币名称、代码 (SOL, USDC, BONK) 或合约地址搜索...",
        es: "Busca por nombre, símbolo (SOL, USDC, BONK) o dirección...",
        ru: "Поиск по названию, тикеру (SOL, USDC, BONK) или адресу...",
      }),
    noResults: t5(lang, {
      en: "No matching Solana tokens found.",
      ar: "لم يتم العثور على عملات مطابقة على Solana.",
      zh: "未找到匹配的 Solana 代币。",
      es: "No se encontraron tokens de Solana.",
      ru: "Подходящие токены Solana не найдены.",
    }),
    searchFailed: t5(lang, {
      en: "Search provider temporarily unavailable.",
      ar: "خدمة البحث غير متاحة مؤقتاً.",
      zh: "搜索服务暂时不可用。",
      es: "Servicio de búsqueda no disponible temporalmente.",
      ru: "Поиск временно недоступен.",
    }),
    clear: t5(lang, { en: "Clear", ar: "مسح", zh: "清除", es: "Limpiar", ru: "Очистить" }),
    liq: t5(lang, { en: "Liq", ar: "السيولة", zh: "流动性", es: "Liq.", ru: "Ликв." }),
  };

  useEffect(() => {
    setQuery(initialValue);
  }, [initialValue]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const cleaned = query.trim();
    if (cleaned.length < 2 || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(cleaned)) {
      setHits([]);
      setError(null);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setLoading(true);
      setError(null);
      setOpen(true);

      try {
        const res = await fetch(
          `/api/v1/tokens/search?chain=${encodeURIComponent(chain)}&q=${encodeURIComponent(cleaned)}`,
          { signal: ctrl.signal }
        );
        const env = (await res.json()) as ApiEnvelope<SearchTokenHit[]>;
        if (!res.ok || !env.ok) {
          setHits([]);
          setError(l.searchFailed);
        } else {
          setHits((env.data ?? []).slice(0, 8));
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setHits([]);
          setError(l.searchFailed);
        }
      } finally {
        setLoading(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [query, chain, l.searchFailed]);

  return (
    <div ref={rootRef} className="relative flex-1" dir="ltr">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      />
      <input
        type="text"
        value={query}
        onChange={(e) => {
          const val = e.target.value;
          setQuery(val);
          onInputChange?.(val);
          setOpen(true);
        }}
        onFocus={() => {
          if (hits.length > 0 || error) setOpen(true);
        }}
        placeholder={l.placeholder}
        aria-label={l.placeholder}
        spellCheck={false}
        autoComplete="off"
        className="font-mono-num w-full rounded-xl border border-slate-600/80 bg-[#070b16] py-3 pl-10 pr-10 text-sm text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:border-cyan-400"
      />
      {loading && (
        <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-cyan-300" />
      )}
      {!loading && query && (
        <button
          type="button"
          onClick={() => {
            setQuery("");
            onInputChange?.("");
            setHits([]);
            setOpen(false);
          }}
          aria-label={l.clear}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {open && (loading || error || hits.length > 0 || (query.trim().length >= 2 && !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(query.trim()))) && (
        <div
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-slate-700 bg-[#0b1224]/98 p-1.5 shadow-2xl backdrop-blur-md"
        >
          {loading && hits.length === 0 && (
            <div className="px-3 py-4 text-center text-xs text-slate-400">
              <Loader2 className="mx-auto mb-1 h-4 w-4 animate-spin text-cyan-300" />
            </div>
          )}

          {!loading && error && (
            <div className="px-3 py-3 text-center text-xs text-amber-300">{error}</div>
          )}

          {!loading && !error && hits.length === 0 && (
            <div className="px-3 py-3 text-center text-xs text-slate-400">{l.noResults}</div>
          )}

          {hits.map((hit) => (
            <div
              key={`${hit.address}-${hit.pairAddress ?? ""}`}
              className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition hover:bg-slate-800/80"
            >
              <button
                type="button"
                onClick={() => {
                  setQuery(hit.address);
                  onInputChange?.(hit.address);
                  setOpen(false);
                  onSelect({
                    address: hit.address,
                    symbol: hit.symbol,
                    name: hit.name,
                  });
                }}
                className="min-w-0 flex-1 text-left"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-white">
                    {hit.symbol ? `$${hit.symbol}` : hit.address.slice(0, 6)}
                  </span>
                  {hit.name && (
                    <span className="truncate text-xs text-slate-300">{hit.name}</span>
                  )}
                  <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-medium text-cyan-200">
                    Solana
                  </span>
                </div>
                <div className="font-mono-num mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-slate-400">
                  <span>
                    {hit.address.slice(0, 6)}…{hit.address.slice(-4)}
                  </span>
                  {hit.liquidityUsd != null && (
                    <span>
                      {l.liq}: {formatCompactUsd(hit.liquidityUsd)}
                    </span>
                  )}
                </div>
              </button>
              <button
                type="button"
                aria-label="Copy address"
                onClick={async (e) => {
                  e.stopPropagation();
                  try {
                    await navigator.clipboard.writeText(hit.address);
                    setCopiedAddr(hit.address);
                    setTimeout(() => setCopiedAddr(null), 1500);
                  } catch {
                    // Ignore clipboard error
                  }
                }}
                className="shrink-0 rounded border border-slate-700 p-1.5 text-slate-400 hover:border-cyan-400/50 hover:text-white"
              >
                {copiedAddr === hit.address ? (
                  <Check className="h-3 w-3 text-cyan-300" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
