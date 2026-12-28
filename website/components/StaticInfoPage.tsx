"use client";

import RadarShell, { useRadarLang } from "@/components/RadarShell";
import type { Lang } from "@/lib/i18n";

export interface InfoSection {
  heading: Record<Lang, string>;
  body: Record<Lang, string[]>;
}

export default function StaticInfoPage({
  title,
  subtitle,
  sections,
}: {
  title: Record<Lang, string>;
  subtitle: Record<Lang, string>;
  sections: InfoSection[];
}) {
  const [lang, setLang] = useRadarLang();

  return (
    <RadarShell
      lang={lang}
      onChangeLang={setLang}
      sectionTitle={title[lang]}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="card-surface rounded-2xl p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {title[lang]}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {subtitle[lang]}
          </p>
        </div>

        <div className="space-y-4">
          {sections.map((s) => (
            <section key={s.heading.en} className="card-surface rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-cyan-200">
                {s.heading[lang]}
              </h2>
              <div className="mt-3 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {s.body[lang].map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </RadarShell>
  );
}
