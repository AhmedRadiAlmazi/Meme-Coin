"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Loader2, Search, X } from "lucide-react";
import { getLangDir, t5, type Lang } from "@/lib/i18n";
import { formatCompactUsd, formatPriceUsd, shortenAddress } from "@/lib/radar/format";
import type { ApiEnvelope, SearchTokenHit } from "@/lib/radar/types";
import TokenTicker from "@/components/TokenTicker";

// Client-side cache + request deduplication to protect free-tier quotas
const searchCache = new Map<string, { hits: SearchTokenHit[]; ts: number }>();
const inflightSearches = new Map<string, Promise<SearchTokenHit[]>>();
const CACHE_MS = 60_000;

async function fetchSearchHits(query: string): Promise<SearchTokenHit[]> {
  const key = query.toLowerCase();
  const hit = searchCache.get(key);
  if (hit && Date.now() - hit.ts < CACHE_MS) return hit.hits;

  const existing = inflightSearches.get(key);
  if (existing) return existing;

  const p = fetch(`/api/v1/tokens/search?chain=solana&q=${encodeURIComponent(query)}`)
    .then((r) => r.json())
    .then((env: ApiEnvelope<SearchTokenHit[]>) => {
      const data = env.ok && Array.isArray(env.data) ? env.data : [];
      searchCache.set(key, { hits: data, ts: Date.now() });
      return data;
    })
    .catch(() => [])
    .finally(() => {
      inflightSearches.delete(key);
    });

  inflightSearches.set(key, p);
  return p;
}

export default function GlobalTokenSearch({
  lang,
  placeholder,
  onSelect,
  className = "",
}: {
  lang: Lang;
  placeholder?: string;
  onSelect?: (hit: SearchTokenHit) => void;
  className?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hits, setHits] = useState<SearchTokenHit[]>([]);
  const boxRef = useRef<HTMLDivElement | null>(null);

  const ph =
    placeholder ??
    t5(lang, {
      en: "Search name, symbol, Mint, or Pair…",
      ar: "ابحث بالاسم أو الرمز أو عنوان Mint…",
      zh: "搜索名称、符号、Mint 或 Pair…",
      es: "Buscar nombre, símbolo, Mint o Pair…",
      ru: "Поиск по имени, символу, Mint или Pair…",
    });

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setHits([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(true);
      setOpen(true);
      fetchSearchHits(trimmed)
        .then((res) => setHits(res))
        .finally(() => setLoading(false));
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  function handleSelect(hit: SearchTokenHit) {
    setOpen(false);
    setQuery("");
    if (onSelect) {
      onSelect(hit);
    } else {
      router.push(`/token/${encodeURIComponent(hit.chain)}/${encodeURIComponent(hit.address)}`);
    }
  }

  return (
    <div ref={boxRef} className={`relative w-full ${className}`} dir={getLangDir(lang)}>
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.trim().length >= 2 && setOpen(true)}
          placeholder={ph}
          aria-label={ph}
          autoComplete="off"
          spellCheck={false}
          className="w-full rounded-xl border border-slate-700/80 bg-[#080d19] py-2 pe-9 ps-9 text-xs text-slate-100 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setHits([]);
              setOpen(false);
            }}
            aria-label="Clear search"
            className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>

      {open && query.trim().length >= 2 && (
        <div className="absolute z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-slate-700/90 bg-[#0d1526] shadow-2xl">
          {loading && hits.length === 0 && (
            <div className="px-4 py-3 text-xs text-slate-400">
              {t5(lang, {
                en: "Searching Solana…",
                ar: "جارٍ البحث في Solana…",
                zh: "正在搜索 Solana…",
                es: "Buscando en Solana…",
                ru: "Поиск в Solana…",
              })}
            </div>
          )}

          {!loading && hits.length === 0 && (
            <div className="px-4 py-3 text-xs text-slate-400">
              {t5(lang, {
                en: "No matching Solana tokens found.",
                ar: "لم يُعثر على عملات مطابقة على Solana.",
                zh: "未找到匹配的 Solana 代币。",
                es: "No se encontraron tokens coincidentes en Solana.",
                ru: "Совпадающие токены в Solana не найдены.",
              })}
            </div>
          )}

          {hits.length > 0 && (
            <ul className="max-h-80 divide-y divide-slate-800/70 overflow-y-auto">
              {hits.slice(0, 8).map((hit) => (
                <li key={hit.address}>
                  <button
                    type="button"
                    onClick={() => handleSelect(hit)}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-start transition hover:bg-slate-800/60"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {hit.symbol && (
                          <TokenTicker symbol={hit.symbol} className="text-xs font-bold text-amber-300" />
                        )}
                        <span className="truncate text-xs font-semibold text-white">
                          {hit.name || shortenAddress(hit.address)}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-cyan-200">
                          Solana
                        </span>
                      </div>
                      <div className="font-mono-num mt-0.5 text-[11px] text-slate-400">
                        {shortenAddress(hit.address, 6, 6)}
                        {hit.dexId ? ` · ${hit.dexId}` : ""}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 text-end">
                      <div>
                        <div className="font-mono-num text-xs font-semibold text-white">
                          {formatPriceUsd(hit.priceUsd)}
                        </div>
                        {hit.liquidityUsd !== null && (
                          <div className="font-mono-num text-[10px] text-slate-400">
                            {formatCompactUsd(hit.liquidityUsd)}
                          </div>
                        )}
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 text-cyan-400" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
