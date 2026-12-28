import { content } from "../lib/i18n";

function collectKeys(obj: unknown, prefix = ""): string[] {
  if (!obj || typeof obj !== "object") return [];
  if (Array.isArray(obj)) {
    return obj.flatMap((v, i) =>
      v && typeof v === "object"
        ? collectKeys(v, `${prefix}[${i}].`)
        : [`${prefix}[${i}]`]
    );
  }
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
    v && typeof v === "object"
      ? collectKeys(v, `${prefix}${k}.`)
      : [`${prefix}${k}`]
  );
}

const langs = ["en", "ar", "zh", "es", "ru"] as const;
const enKeys = new Set(collectKeys(content.en));
let failed = false;

for (const lang of langs) {
  const curKeys = new Set(collectKeys(content[lang]));
  const missing = [...enKeys].filter((k) => !curKeys.has(k));
  const extra = [...curKeys].filter((k) => !enKeys.has(k));
  const empties: string[] = [];

  function checkEmpty(val: unknown, path = "") {
    if (typeof val === "string") {
      if (val.trim() === "") empties.push(path);
    } else if (Array.isArray(val)) {
      val.forEach((v, i) => checkEmpty(v, `${path}[${i}]`));
    } else if (val && typeof val === "object") {
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        checkEmpty(v, path ? `${path}.${k}` : k);
      }
    }
  }
  checkEmpty(content[lang]);

  console.log(
    `[i18n] ${lang}: keys=${curKeys.size}/${enKeys.size}, missing=${missing.length}, extra=${extra.length}, empty=${empties.length}`
  );
  if (missing.length || extra.length || empties.length) {
    failed = true;
    if (missing.length) console.error(`  missing:`, missing);
    if (extra.length) console.error(`  extra:`, extra);
    if (empties.length) console.error(`  empty:`, empties);
  }
}

if (failed) {
  process.exit(1);
}
console.log("[i18n] All 5 languages passed key parity and non-empty checks.");
