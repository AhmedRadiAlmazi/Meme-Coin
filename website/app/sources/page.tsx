import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Data Sources & Attribution — FALQO Radar",
  description: "External data providers, attribution, and free-tier limitations.",
};

export default function SourcesPage() {
  return (
    <StaticInfoPage
      title={{
        en: "Data Sources & Attribution",
        ar: "مصادر البيانات والإسناد",
        zh: "数据来源与署名",
        es: "Fuentes de datos y atribución",
        ru: "Источники данных и атрибуция",
      }}
      subtitle={{
        en: "FALQO Radar relies strictly on free, public, and documented data sources with clear attribution.",
        ar: "تعتمد عين الصقر حصراً على مصادر مجانية وموثقة مع إسناد واضح لكل معلومة.",
        zh: "FALQO Radar 仅依赖免费、公开且有据可查的数据源，并提供清晰署名。",
        es: "FALQO Radar depende estrictamente de fuentes de datos gratuitas, públicas y documentadas con atribución clara.",
        ru: "FALQO Radar опирается исключительно на бесплатные, публичные и документированные источники с явным указанием авторства.",
      }}
      sections={[
        {
          heading: {
            en: "Blockchain RPC Providers",
            ar: "مزودو بيانات البلوكشين (Solana RPC)",
            zh: "区块链 RPC 提供商",
            es: "Proveedores RPC de blockchain",
            ru: "RPC-провайдеры блокчейна",
          },
          body: {
            en: [
              "Helius (Primary when configured via Worker Secret), Alchemy (Failover), and Solana Public RPC (emergency fallback only).",
            ],
            ar: [
              "Helius (الأساسي عند ضبط المفتاح السري)، Alchemy (احتياطي)، وSolana Public RPC (طوارئ فقط).",
            ],
            zh: [
              "Helius（通过 Worker Secret 配置时的主节点）、Alchemy（故障转移）以及 Solana Public RPC（仅作紧急回退）。",
            ],
            es: [
              "Helius (principal cuando está configurado mediante Worker Secret), Alchemy (respaldo) y Solana Public RPC (solo emergencia).",
            ],
            ru: [
              "Helius (основной при настройке Worker Secret), Alchemy (резервный) и Solana Public RPC (только аварийный fallback).",
            ],
          },
        },
        {
          heading: {
            en: "Market Data & Explorers",
            ar: "بيانات السوق والمستكشفات",
            zh: "市场数据与区块浏览器",
            es: "Datos de mercado y exploradores",
            ru: "Рыночные данные и обозреватели",
          },
          body: {
            en: [
              "DexScreener API provides real-time DEX pair prices, liquidity, and trading activity. GeckoTerminal API v2 provides fallback token metrics and OHLCV historical charts.",
              "Verification links point directly to Solscan, DexScreener, and RugCheck.",
            ],
            ar: [
              "يوفر DexScreener أسعار أزواج التداول والسيولة والنشاط، بينما يعمل GeckoTerminal v2 كمزود احتياطي ومصدر الشموع التاريخية.",
              "روابط الأدلة تحيل مباشرة إلى Solscan وDexScreener وRugCheck.",
            ],
            zh: [
              "DexScreener API 提供实时 DEX 交易对价格、流动性及交易活动；GeckoTerminal API v2 提供备用代币指标及 OHLCV 历史 K 线图。",
              "验证链接直接指向 Solscan、DexScreener 和 RugCheck。",
            ],
            es: [
              "DexScreener API proporciona precios en tiempo real, liquidez y actividad DEX. GeckoTerminal API v2 ofrece métricas de respaldo y gráficos OHLCV.",
              "Los enlaces de verificación apuntan directamente a Solscan, DexScreener y RugCheck.",
            ],
            ru: [
              "DexScreener API предоставляет цены пар DEX, ликвидность и активность в реальном времени. GeckoTerminal API v2 служит резервным источником и источником графиков OHLCV.",
              "Ссылки для проверки ведут напрямую на Solscan, DexScreener и RugCheck.",
            ],
          },
        },
      ]}
    />
  );
}
