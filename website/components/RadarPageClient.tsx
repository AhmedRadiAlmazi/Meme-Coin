"use client";

import RadarShell, { useRadarLang } from "@/components/RadarShell";
import FalconRadar from "@/components/FalconRadar";
import { content } from "@/lib/i18n";

export default function RadarPageClient() {
  const [lang, setLang] = useRadarLang();
  const t = content[lang];

  return (
    <RadarShell lang={lang} onChangeLang={setLang} sectionTitle={t.nav.radar}>
      <FalconRadar lang={lang} mode="full" />
    </RadarShell>
  );
}
