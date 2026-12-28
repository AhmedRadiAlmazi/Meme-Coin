"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LANG_OPTIONS, type Lang } from "@/lib/i18n";

export default function LanguageSwitcher({
  lang,
  onChange,
  ariaLabel = "Select language",
}: {
  lang: Lang;
  onChange: (next: Lang) => void;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const current = LANG_OPTIONS.find((opt) => opt.code === lang) ?? LANG_OPTIONS[0];

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-600/80 bg-[#131e35] px-2.5 py-1.5 text-xs font-semibold text-slate-100 transition hover:border-cyan-400/60 hover:text-white"
      >
        <Globe className="h-3.5 w-3.5 text-cyan-400" />
        <span className="hidden sm:inline">{current.label}</span>
        <span className="sm:hidden">{current.shortLabel}</span>
        <ChevronDown
          className={`h-3 w-3 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute end-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-xl border border-slate-700/90 bg-[#0b1224]/95 p-1 shadow-2xl shadow-black/50 backdrop-blur-md"
        >
          {LANG_OPTIONS.map((opt) => {
            const active = opt.code === lang;
            return (
              <li key={opt.code} role="option" aria-selected={active}>
                <button
                  type="button"
                  dir={opt.dir}
                  onClick={() => {
                    setOpen(false);
                    if (opt.code !== lang) onChange(opt.code);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-xs font-medium transition ${
                    active
                      ? "bg-cyan-500/15 text-cyan-200"
                      : "text-slate-200 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <span>{opt.label}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-cyan-300" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
