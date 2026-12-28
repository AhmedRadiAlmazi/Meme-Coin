import type { ApiEnvelope, TokenAnalysisResult } from "./types";

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvCell(val: string | number | null | undefined): string {
  const s = val === null || val === undefined ? "" : String(val);
  // Protect against spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportTokenReportJson(
  envelope: ApiEnvelope<TokenAnalysisResult>
): void {
  const data = envelope.data;
  if (!data) return;
  const payload = {
    platform: "FALQO Radar",
    generatedAt: new Date().toISOString(),
    chain: envelope.chain,
    sources: envelope.meta.source,
    status: envelope.meta.status,
    disclaimer: envelope.meta.disclaimer,
    token: data.core,
    market: data.market,
    risk: data.risk,
    checks: data.checks,
  };
  const safeSymbol = (data.market?.symbol || data.core.address.slice(0, 8)).replace(/[^a-zA-Z0-9_-]/g, "");
  triggerDownload(
    `falqo-radar-${safeSymbol}.json`,
    JSON.stringify(payload, null, 2),
    "application/json"
  );
}

export function exportTokenReportCsv(
  envelope: ApiEnvelope<TokenAnalysisResult>
): void {
  const data = envelope.data;
  if (!data) return;
  const rows: Array<[string, string | number | null | undefined]> = [
    ["Platform", "FALQO Radar"],
    ["Chain", envelope.chain],
    ["Mint Address", data.core.address],
    ["Name", data.market?.name],
    ["Symbol", data.market?.symbol],
    ["Program", data.core.program],
    ["Decimals", data.core.decimals],
    ["Total Supply", data.core.totalSupplyFormatted],
    ["Mint Authority", data.core.mintAuthorityState],
    ["Freeze Authority", data.core.freezeAuthorityState],
    ["Price USD", data.market?.priceUsd],
    ["Market Cap USD", data.market?.marketCap],
    ["FDV USD", data.market?.fdv],
    ["Liquidity USD", data.market?.liquidityUsd],
    ["24h Volume USD", data.market?.volume24hUsd],
    ["Pair Age Hours", data.market?.pairAgeHours],
    ["Risk Score (0-100)", data.risk.score ?? "Insufficient Data"],
    ["Risk Level", data.risk.riskLevel],
    ["Data Coverage", `${Math.round(data.risk.dataCoverage * 100)}%`],
    ["Data Confidence", `${Math.round(data.risk.dataConfidence * 100)}%`],
    ["Sources", envelope.meta.source.join("; ")],
    ["Fetched At", envelope.meta.fetchedAt],
    ["Disclaimer", envelope.meta.disclaimer],
  ];

  const header = ["Field", "Value"].map(csvCell).join(",");
  const body = rows.map(([k, v]) => [csvCell(k), csvCell(v)].join(",")).join("\n");
  const safeSymbol = (data.market?.symbol || data.core.address.slice(0, 8)).replace(/[^a-zA-Z0-9_-]/g, "");
  triggerDownload(`falqo-radar-${safeSymbol}.csv`, `${header}\n${body}`, "text/csv;charset=utf-8");
}

export function formatShareSummary(
  envelope: ApiEnvelope<TokenAnalysisResult>,
  pageUrl: string,
  isAr: boolean
): string {
  const data = envelope.data;
  if (!data) return pageUrl;
  const label = data.market?.symbol ? `$${data.market.symbol}` : data.core.address.slice(0, 8);
  const score =
    data.risk.score !== null ? `${data.risk.score}/100` : isAr ? "بيانات غير كافية" : "Insufficient Data";
  return isAr
    ? `تقرير عين الصقر (FALQO Radar) للعملة ${label} | مؤشر المخاطر: ${score} | التغطية: ${Math.round(data.risk.dataCoverage * 100)}% | تحليل معلوماتي فقط: ${pageUrl}`
    : `FALQO Radar report for ${label} | Risk Score: ${score} | Coverage: ${Math.round(data.risk.dataCoverage * 100)}% | Informational only: ${pageUrl}`;
}
