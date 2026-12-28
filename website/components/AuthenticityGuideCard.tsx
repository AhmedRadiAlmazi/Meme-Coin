"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Search, ShieldQuestion } from "lucide-react";
import type { ApiEnvelope, SearchTokenHit } from "@/lib/radar/types";
import type { Lang } from "@/lib/i18n";

function fmtUsd(val: number | null) {
  if (val === null || !Number.isFinite(val)) return "—";
  if (val < 0.001) return `$${val.toFixed(8)}`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export default function AuthenticityGuideCard({
  chain,
  address,
  symbol,
  lang,
}: {
  chain: string;
  address: string;
  symbol?: string | null;
  lang: Lang;
}) {
  const isAr = lang === "ar";
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState(false);
  const [hits, setHits] = useState<SearchTokenHit[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function checkSimilar() {
    if (!symbol || symbol.trim().length < 2) return;
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(
        `/api/v1/token/${encodeURIComponent(chain)}/${encodeURIComponent(address)}/similar?q=${encodeURIComponent(symbol.trim())}`
      );
      const env = (await r.json()) as ApiEnvelope<SearchTokenHit[]>;
      if (!env.ok || !env.data) {
        setError(
          isAr
            ? "تعذر فحص الرموز المشابهة حالياً."
            : "Unable to check similar symbols right now."
        );
        setHits([]);
      } else {
        setHits(env.data);
      }
      setChecked(true);
    } catch {
      setError(
        isAr
          ? "تعذر فحص الرموز المشابهة حالياً."
          : "Unable to check similar symbols right now."
      );
    } finally {
      setLoading(false);
    }
  }

  const tips = isAr
    ? [
        "طابق عنوان العقد/Mint الكامل حرفياً مع الموقع الرسمي أو الحسابات الموثقة للمشروع.",
        "تحقق من عمر الزوج (Pair Age) — العملة الأصلية غالباً أقدم من النسخ المقلدة.",
        "قارن عمق السيولة والحجم الحقيقي؛ النسخ المقلدة غالباً سيولتها ضعيفة جداً.",
        "افحص صلاحيات Mint/Freeze وامتدادات Token-2022 وأكبر 20 حساب توكن.",
        "إذا وُجدت عدة عملات بنفس الاسم ولم تتأكد من الـ Mint الرسمي — تجنّب التفاعل معها.",
      ]
    : [
        "Match the full Mint address character-for-character with official project channels.",
        "Check Pair Age — original pools are typically older than copycat launches.",
        "Compare liquidity depth and real volume; copycats often have very thin pools.",
        "Inspect Mint/Freeze authorities, Token-2022 extensions, and Top 20 token accounts.",
        "If multiple tokens share the same name and you cannot verify the official Mint, avoid interacting.",
      ];

  return (
    <section className="card-surface rounded-2xl border-amber-400/25 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldQuestion className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
          <div>
            <h2 className="font-display text-base font-bold text-white">
              {isAr
                ? "كيف تميّز العملة الأصلية عن النسخ المقلّدة؟"
                : "How to Distinguish the Original Token from Copycats"}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {isAr
                ? "على Solana يمكن إنشاء عملات بنفس الاسم والشعار خلال ثوانٍ — لا تعتمد على الاسم وحده."
                : "On Solana anyone can launch tokens with identical names and logos — never rely on name alone."}
            </p>
          </div>
        </div>

        {chain === "solana" && symbol && symbol.trim().length >= 2 && (
          <button
            type="button"
            onClick={checkSimilar}
            disabled={loading}
            className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
          >
            <Search className={`h-3.5 w-3.5 text-amber-300 ${loading ? "animate-pulse" : ""}`} />
            {loading
              ? isAr
                ? "جارٍ الفحص..."
                : "Checking..."
              : isAr
                ? `فحص الرموز المشابهة لـ $${symbol}`
                : `Check similar $${symbol} tokens`}
          </button>
        )}
      </div>

      <ul className="list-disc space-y-1.5 ps-5 text-xs leading-relaxed text-[var(--text-secondary)]">
        {tips.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      {checked && !error && hits.length === 0 && (
        <p className="rounded-lg border border-slate-800 bg-[#080d19] px-3 py-2 text-xs text-slate-300">
          {isAr
            ? "لم تُرصد عملات أخرى مطابقة حالياً في نتائج البحث المخبأة."
            : "No other matching Solana tokens were found in the current search results."}
        </p>
      )}

      {checked && hits.length > 0 && (
        <div className="space-y-2 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {isAr
                ? `تم رصد ${hits.length} عملة أخرى باسم أو رمز مشابه على Solana — طابق عنوان Mint الرسمي:`
                : `Found ${hits.length} other Solana token(s) with a similar symbol/name — verify the official Mint:`}
            </span>
          </div>
          <div className="divide-y divide-amber-400/15">
            {hits.map((h) => (
              <div
                key={h.address}
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">
                    {h.symbol ? `$${h.symbol}` : "—"}
                  </span>{" "}
                  <span className="text-[var(--text-muted)]">{h.name || ""}</span>
                  <div className="font-mono-num text-[11px] text-amber-200/80">
                    {h.address.slice(0, 8)}…{h.address.slice(-6)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-slate-200">
                    {isAr ? "السيولة:" : "Liq:"} {fmtUsd(h.liquidityUsd)}
                  </span>
                  <Link
                    href={`/token/solana/${encodeURIComponent(h.address)}`}
                    className="inline-flex items-center gap-1 text-cyan-300 hover:underline"
                  >
                    {isAr ? "فحص" : "Inspect"}
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
