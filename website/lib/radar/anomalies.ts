import type { Lang } from "../i18n";
import type { TokenMarketInfo } from "./types";

export interface AnomalyIndicator {
  id: string;
  severity: "info" | "warning";
  metricValue: string;
  title: Record<Lang, string>;
  note: Record<Lang, string>;
}

/**
 * Rule-based, non-accusatory anomaly indicators ($0, no AI service needed).
 * Flags signals that warrant closer manual review — never claims proof of fraud or wash trading.
 */
export function detectTokenAnomalies(market: TokenMarketInfo | null): AnomalyIndicator[] {
  if (!market) return [];
  const items: AnomalyIndicator[] = [];

  if (market.priceChange24h !== null && Math.abs(market.priceChange24h) >= 40) {
    items.push({
      id: "sharp_price_move",
      severity: "warning",
      metricValue: `${market.priceChange24h > 0 ? "+" : ""}${market.priceChange24h.toFixed(1)}%`,
      title: {
        en: "Sharp 24h price swing",
        ar: "تغير سعري حاد خلال 24 ساعة",
        zh: "24小时价格剧烈波动",
        es: "Fuerte variación de precio en 24h",
        ru: "Резкое изменение цены за 24ч",
      },
      note: {
        en: "High short-term volatility warrants closer review before interacting.",
        ar: "التقلب المرتفع يستدعي مراجعة إضافية قبل اتخاذ أي قرار.",
        zh: "短期高波动性提示在交互前需更审慎地核查。",
        es: "La alta volatilidad a corto plazo requiere una revisión más detallada.",
        ru: "Высокая краткосрочная волатильность требует дополнительной проверки.",
      },
    });
  }

  if (
    market.volume24hUsd !== null &&
    market.liquidityUsd !== null &&
    market.liquidityUsd > 0
  ) {
    const volToLiq = market.volume24hUsd / market.liquidityUsd;
    if (volToLiq >= 10) {
      items.push({
        id: "elevated_vol_liq_ratio",
        severity: "info",
        metricValue: `${volToLiq.toFixed(1)}x`,
        title: {
          en: "Elevated volume-to-liquidity ratio",
          ar: "ارتفاع نسبة حجم التداول إلى السيولة",
          zh: "成交量与流动性比率偏高",
          es: "Alta relación volumen / liquidez",
          ru: "Высокое отношение объема к ликвидности",
        },
        note: {
          en: "Observed trading volume is much higher than pool liquidity. This is an indicator for further review, not proof of wash trading.",
          ar: "حجم التداول أعلى بكثير من عمق السيولة. هذا مؤشر للمراجعة الإضافية فقط وليس دليلاً قاطعاً على تلاعب.",
          zh: "观察到的成交量远高于资金池流动性。这仅作为进一步审查的指标，而非刷量交易的证明。",
          es: "El volumen observado supera ampliamente la liquidez del pool. Es solo un indicador para revisar, no prueba de manipulación.",
          ru: "Объем торгов значительно превышает ликвидность пула. Это сигнал для проверки, а не доказательство накрутки.",
        },
      });
    }
  }

  if (market.liquidityUsd !== null && market.liquidityUsd < 5_000) {
    items.push({
      id: "thin_liquidity",
      severity: "warning",
      metricValue: `$${market.liquidityUsd.toLocaleString("en-US", { maximumFractionDigits: 0 })}`,
      title: {
        en: "Very thin pool liquidity",
        ar: "سيولة منخفضة جداً في الزوج الأساسي",
        zh: "主资金池流动性极低",
        es: "Liquidez muy baja en el pool",
        ru: "Очень низкая ликвидность пула",
      },
      note: {
        en: "Small orders can move price sharply and cause high slippage.",
        ar: "الصفقات الصغيرة قد تحرّك السعر بشدة وتسبب انزلاقاً سعرياً كبيراً.",
        zh: "小额订单即可大幅拉动价格并造成严重滑点。",
        es: "Órdenes pequeñas pueden mover el precio bruscamente y causar alto deslizamiento.",
        ru: "Небольшие ордера могут резко двигать цену и вызывать высокое проскальзывание.",
      },
    });
  }

  if (market.buys24h !== null && market.sells24h !== null) {
    const total = market.buys24h + market.sells24h;
    if (total >= 20) {
      const sellShare = market.sells24h / total;
      if (sellShare >= 0.75) {
        items.push({
          id: "heavy_sell_skew",
          severity: "warning",
          metricValue: `${Math.round(sellShare * 100)}%`,
          title: {
            en: "One-sided sell activity",
            ar: "تركّز ملحوظ في عمليات البيع",
            zh: "单边抛售活跃",
            es: "Actividad unilateral de venta",
            ru: "Односторонняя активность продаж",
          },
          note: {
            en: "Recent 24h transactions skew heavily toward sells.",
            ar: "معاملات آخر 24 ساعة تميل بوضوح نحو البيع.",
            zh: "过去 24 小时内的交易明显偏向卖出。",
            es: "Las transacciones de las últimas 24h se inclinan fuertemente hacia las ventas.",
            ru: "Транзакции за последние 24ч сильно смещены в сторону продаж.",
          },
        });
      } else if (sellShare <= 0.15) {
        items.push({
          id: "heavy_buy_skew",
          severity: "info",
          metricValue: `${Math.round((1 - sellShare) * 100)}%`,
          title: {
            en: "One-sided buy activity",
            ar: "تركّز ملحوظ في عمليات الشراء",
            zh: "单边买入活跃",
            es: "Actividad unilateral de compra",
            ru: "Односторонняя активность покупок",
          },
          note: {
            en: "Recent 24h transactions skew heavily toward buys; verify whether selling works normally.",
            ar: "معاملات آخر 24 ساعة تميل بوضوح نحو الشراء؛ تحقق من طبيعة السيولة والبيع.",
            zh: "过去 24 小时内的交易明显偏向买入；请核实卖出功能是否正常。",
            es: "Las transacciones de las últimas 24h se inclinan hacia compras; verifica si la venta funciona con normalidad.",
            ru: "Транзакции за 24ч смещены в сторону покупок; проверьте, работает ли продажа.",
          },
        });
      }
    }
  }

  return items;
}
