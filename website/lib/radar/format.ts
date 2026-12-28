import { t5, type Lang } from "@/lib/i18n";

/**
 * Compact, human-readable USD formatting ($1.83M, $69.43B, $12.4K).
 * Keeps full precision for small meme coin prices.
 */
export function formatCompactUsd(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  const abs = Math.abs(val);
  const sign = val < 0 ? "-" : "";
  if (abs === 0) return "$0";
  if (abs < 0.0001) return `${sign}$${abs.toFixed(8)}`;
  if (abs < 1) return `${sign}$${abs.toFixed(4)}`;
  if (abs < 1_000) return `${sign}$${abs.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  if (abs < 1_000_000) return `${sign}$${(abs / 1_000).toFixed(2)}K`;
  if (abs < 1_000_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
}

export function formatExactUsd(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  if (Math.abs(val) < 0.001) return `$${val.toFixed(8)}`;
  return `$${val.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function formatPriceUsd(val: number | null | undefined): string {
  return formatCompactUsd(val);
}

export function shortenAddress(addr: string | null | undefined, start = 6, end = 4): string {
  if (!addr) return "—";
  if (addr.length <= start + end + 2) return addr;
  return `${addr.slice(0, start)}…${addr.slice(-end)}`;
}

/**
 * Never displays a misleading "0%" for small positive ratios like 0.0026%.
 */
export function formatRatioPct(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  if (val === 0) return "0%";
  if (val > 0 && val < 0.01) return "<0.01%";
  return `${val.toFixed(2).replace(/\.00$/, "")}%`;
}

/**
 * Converts pairAgeHours (e.g. 20767.9h) into human-readable duration across all 5 languages.
 */
export function formatPairAge(hours: number | null | undefined, lang: Lang): string {
  if (hours === null || hours === undefined || !Number.isFinite(hours) || hours < 0) {
    return "—";
  }
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return t5(lang, {
      en: `${mins}m`,
      ar: `${mins} دقيقة`,
      zh: `${mins}分钟`,
      es: `${mins} min`,
      ru: `${mins} мин`,
    });
  }
  if (hours < 48) {
    const h = Math.round(hours);
    return t5(lang, {
      en: `${h}h`,
      ar: `${h} ساعة`,
      zh: `${h}小时`,
      es: `${h} h`,
      ru: `${h} ч`,
    });
  }
  const days = Math.floor(hours / 24);
  if (days < 60) {
    return t5(lang, {
      en: `${days}d`,
      ar: `${days} يوماً`,
      zh: `${days}天`,
      es: `${days} d`,
      ru: `${days} дн.`,
    });
  }
  const years = Math.floor(days / 365);
  const remMonths = Math.floor((days % 365) / 30);
  if (years >= 1) {
    return t5(lang, {
      en: remMonths > 0 ? `~${years}y ${remMonths}mo` : `~${years}y`,
      ar:
        remMonths > 0
          ? years === 2
            ? `سنتان و${remMonths} أشهر تقريباً`
            : years === 1
              ? `سنة و${remMonths} أشهر تقريباً`
              : `${years} سنوات و${remMonths} أشهر تقريباً`
          : years === 2
            ? "سنتان تقريباً"
            : years === 1
              ? "سنة تقريباً"
              : `${years} سنوات تقريباً`,
      zh: remMonths > 0 ? `约 ${years}年${remMonths}个月` : `约 ${years}年`,
      es: remMonths > 0 ? `~${years}a ${remMonths}m` : `~${years}a`,
      ru: remMonths > 0 ? `~${years} г. ${remMonths} мес.` : `~${years} г.`,
    });
  }
  const months = Math.floor(days / 30);
  return t5(lang, {
    en: `~${months}mo`,
    ar: months === 2 ? "شهران تقريباً" : `${months} أشهر تقريباً`,
    zh: `约 ${months}个月`,
    es: `~${months} meses`,
    ru: `~${months} мес.`,
  });
}

const HARD_CAP_LABELS: Record<string, Record<Lang, string>> = {
  active_mint_authority: {
    en: "Mint Authority is active (new tokens can be minted)",
    ar: "صلاحية إصدار العملات نشطة (يمكن إصدار وحدات إضافية)",
    zh: "铸造权限处于活跃状态（可增发新代币）",
    es: "La autoridad de emisión (Mint) está activa",
    ru: "Право выпуска (Mint) активно — возможна доэмиссия",
  },
  active_freeze_authority: {
    en: "Freeze Authority is active (accounts can be frozen)",
    ar: "صلاحية تجميد الحسابات نشطة (يمكن تجميد أرصدة المستخدمين)",
    zh: "冻结权限处于活跃状态（可冻结用户账户）",
    es: "La autoridad de congelación (Freeze) está activa",
    ru: "Право заморозки (Freeze) активно — счета могут быть заморожены",
  },
  token_2022_permanent_delegate: {
    en: "Token-2022 Permanent Delegate enabled",
    ar: "المفوض الدائم (Permanent Delegate) مفعّل في Token-2022",
    zh: "已启用 Token-2022 永久授权人 (Permanent Delegate)",
    es: "Delegado permanente de Token-2022 habilitado",
    ru: "Включён постоянный делегат Token-2022",
  },
  token_2022_default_frozen: {
    en: "Token-2022 accounts are frozen by default",
    ar: "حسابات Token-2022 مجمّدة افتراضياً عند الإنشاء",
    zh: "Token-2022 账户默认处于冻结状态",
    es: "Las cuentas Token-2022 están congeladas por defecto",
    ru: "Аккаунты Token-2022 заморожены по умолчанию",
  },
};

export function formatHardCapLabel(code: string, lang: Lang): string {
  return HARD_CAP_LABELS[code]?.[lang] ?? code;
}

export function formatCheckStatusLabel(
  status: string,
  checkId: string,
  value: string | null,
  lang: Lang
): string {
  if (checkId === "mint_authority" || checkId === "freeze_authority") {
    if (value === "active") {
      return t5(lang, { en: "Active", ar: "نشطة", zh: "活跃", es: "Activa", ru: "Активно" });
    }
    if (value === "revoked") {
      return t5(lang, { en: "Revoked", ar: "ملغاة", zh: "已撤销", es: "Revocada", ru: "Отозвано" });
    }
  }
  if (status === "not_applicable") {
    return t5(lang, { en: "N/A", ar: "غير منطبق", zh: "不适用", es: "N/A", ru: "Н/П" });
  }
  if (status === "unavailable") {
    return t5(lang, { en: "Unavailable", ar: "غير متاح", zh: "不可用", es: "No disponible", ru: "Недоступно" });
  }
  if (status === "unknown") {
    return t5(lang, { en: "Unknown", ar: "غير معروف", zh: "未知", es: "Desconocido", ru: "Неизвестно" });
  }
  if (status === "high_risk") {
    return t5(lang, { en: "High Risk", ar: "مخاطر مرتفعة", zh: "高风险", es: "Riesgo alto", ru: "Высокий риск" });
  }
  if (status === "warning") {
    return t5(lang, { en: "Caution", ar: "انتباه", zh: "注意", es: "Precaución", ru: "Внимание" });
  }
  return t5(lang, { en: "Observed OK", ar: "مرصود بدون خطر", zh: "无异常信号", es: "Sin señal de riesgo", ru: "Без сигнала риска" });
}
