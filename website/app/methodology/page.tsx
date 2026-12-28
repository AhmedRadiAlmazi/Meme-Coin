import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Risk Methodology — FALQO Radar",
  description: "Transparent v1.0.0 risk scoring methodology and hard cap rules.",
};

export default function MethodologyPage() {
  return (
    <StaticInfoPage
      title={{
        en: "Risk Scoring Methodology (v1.0.0)",
        ar: "منهجية تقييم المخاطر (v1.0.0)",
        zh: "风险评分方法论 (v1.0.0)",
        es: "Metodología de evaluación de riesgo (v1.0.0)",
        ru: "Методология оценки рисков (v1.0.0)",
      }}
      subtitle={{
        en: "We never label any token 'Safe' unconditionally. Scores reflect observed on-chain and market signals only.",
        ar: "لا نستخدم كلمة 'آمنة' بصورة مطلقة. الدرجات تعكس المؤشرات المرصودة على السلسلة وفي السوق فقط.",
        zh: "我们绝不无条件地将任何代币标记为“安全”。评分仅反映观察到的链上和市场信号。",
        es: "Nunca etiquetamos ningún token como 'Seguro' de forma absoluta. Las puntuaciones reflejan solo señales observadas.",
        ru: "Мы никогда не называем токен «безопасным» безоговорочно. Оценки отражают лишь наблюдаемые ончейн- и рыночные сигналы.",
      }}
      sections={[
        {
          heading: {
            en: "Three Separated Metrics",
            ar: "فصل ثلاثة مقاييس مستقلة",
            zh: "三项独立指标",
            es: "Tres métricas separadas",
            ru: "Три независимых показателя",
          },
          body: {
            en: [
              "Risk Score (0–100): Higher indicates fewer observed risk indicators. Returns null when Data Coverage is below 60%.",
              "Data Coverage (0–100%): Percentage of weighted checks that returned verifiable data. Missing data never counts as safe.",
              "Data Confidence (0–100%): Adjusts down when data is stale or when FDV is used as a fallback for missing Market Cap.",
            ],
            ar: [
              "مؤشر المخاطر (0–100): القيمة الأعلى تعني مؤشرات مخاطر أقل. يُعرض فارغاً (Insufficient Data) عندما تقل تغطية البيانات عن 60%.",
              "تغطية البيانات: نسبة الأوزان التي توفرت لها بيانات فعلية. غياب البيانات لا يُحسب أبداً كدليل أمان.",
              "ثقة البيانات: تنخفض عند استخدام بيانات مخبأة قديمة (stale) أو الاعتماد على FDV عند غياب Market Cap.",
            ],
            zh: [
              "风险评分 (0–100)：分数越高表示观察到的风险指标越少。当数据覆盖率低于 60% 时返回空值。",
              "数据覆盖率 (0–100%)：返回可验证数据的加权检查项比例。数据缺失绝不被视作安全。",
              "数据置信度 (0–100%)：当数据过期或市值缺失而回退使用 FDV 时，置信度会相应下调。",
            ],
            es: [
              "Puntuación de riesgo (0–100): Valores más altos indican menos indicadores de riesgo. Devuelve nulo si la cobertura es inferior al 60%.",
              "Cobertura de datos (0–100%): Porcentaje de controles ponderados con datos verificables. La falta de datos nunca cuenta como seguridad.",
              "Confianza de datos (0–100%): Disminuye cuando los datos están desactualizados o se usa FDV por falta de Market Cap.",
            ],
            ru: [
              "Оценка риска (0–100): чем выше, тем меньше наблюдаемых признаков риска. Не вычисляется при покрытии данных ниже 60%.",
              "Покрытие данных (0–100%): доля взвешенных проверок с подтвержденными данными. Отсутствие данных никогда не считается безопасностью.",
              "Достоверность данных (0–100%): снижается при устаревших данных или использовании FDV вместо Market Cap.",
            ],
          },
        },
        {
          heading: {
            en: "Category Weights (100 Points Total)",
            ar: "أوزان الفئات (100 نقطة)",
            zh: "类别权重（总计 100 分）",
            es: "Pesos por categoría (100 puntos en total)",
            ru: "Веса категорий (всего 100 баллов)",
          },
          body: {
            en: [
              "Authorities (30 pts): Mint Authority (15), Freeze Authority (10), Metadata Mutability (5).",
              "Contract Extensions / Token-2022 (15 pts): Permanent Delegate (6), Transfer Hook (4), Transfer Fee (3), Default Account State (2). Standard SPL tokens receive N/A (15/15).",
              "Holder Concentration (15 pts): Evaluated via Solana RPC getTokenLargestAccounts.",
              "Liquidity (20 pts): Liquidity/Market Cap ratio (12) and USD liquidity depth (8).",
              "Market Age (10 pts): Age of primary DEX trading pair.",
              "Activity & Reliability (10 pts): 24h buy/sell balance (6) and data freshness (4).",
            ],
            ar: [
              "صلاحيات التحكم (30 نقطة): Mint Authority (15)، Freeze Authority (10)، قابلية تعديل الميتاداتا (5).",
              "امتدادات العقد Token-2022 (15 نقطة): المفوض الدائم (6)، Transfer Hook (4)، رسوم التحويل (3)، الحالة الافتراضية للحساب (2).",
              "تركّز الملكية (15 نقطة): عبر Solana RPC getTokenLargestAccounts.",
              "السيولة (20 نقطة): نسبة السيولة إلى القيمة السوقية (12) وعمق السيولة بالدولار (8).",
              "عمر السوق (10 نقاط): عمر زوج التداول الأساسي.",
              "النشاط وموثوقية البيانات (10 نقاط): توازن الشراء/البيع (6) وحداثة البيانات (4).",
            ],
            zh: [
              "权限控制（30 分）：铸造权限 (15)、冻结权限 (10)、元数据可变性 (5)。",
              "合约扩展 / Token-2022（15 分）：永久授权人 (6)、转账钩子 (4)、转账费 (3)、默认账户状态 (2)。标准 SPL 代币记为 N/A (15/15)。",
              "持仓集中度（15 分）：通过 Solana RPC getTokenLargestAccounts 评估。",
              "流动性（20 分）：流动性/市值比率 (12) 与美元深度 (8)。",
              "市场年龄（10 分）：主 DEX 交易对的存续时间。",
              "活跃度与可靠性（10 分）：24小时买卖平衡 (6) 与数据时效性 (4)。",
            ],
            es: [
              "Autoridades (30 pts): Mint Authority (15), Freeze Authority (10), Mutabilidad de metadatos (5).",
              "Extensiones / Token-2022 (15 pts): Delegado permanente (6), Transfer Hook (4), Comisión de transferencia (3), Estado por defecto (2). Los SPL estándar reciben N/A (15/15).",
              "Concentración de poseedores (15 pts): Evaluada vía Solana RPC getTokenLargestAccounts.",
              "Liquidez (20 pts): Relación Liquidez/Cap. mercado (12) y profundidad en USD (8).",
              "Antigüedad del mercado (10 pts): Edad del par DEX principal.",
              "Actividad y fiabilidad (10 pts): Balance compra/venta 24h (6) y frescura de datos (4).",
            ],
            ru: [
              "Полномочия (30 баллов): Mint Authority (15), Freeze Authority (10), изменяемость метаданных (5).",
              "Расширения / Token-2022 (15 баллов): постоянный делегат (6), Transfer Hook (4), комиссия за перевод (3), статус по умолчанию (2). Стандартный SPL получает Н/П (15/15).",
              "Концентрация держателей (15 баллов): оценивается через Solana RPC getTokenLargestAccounts.",
              "Ликвидность (20 баллов): отношение ликвидности к капитализации (12) и глубина в USD (8).",
              "Возраст рынка (10 баллов): возраст основной пары DEX.",
              "Активность и надежность (10 баллов): баланс покупок/продаж за 24ч (6) и актуальность данных (4).",
            ],
          },
        },
        {
          heading: {
            en: "Hard Risk Caps & Neutrality",
            ar: "قواعد السقف الحرج والحياد التام",
            zh: "硬性风险上限与中立性",
            es: "Límites críticos y neutralidad",
            ru: "Жесткие лимиты риска и нейтральность",
          },
          body: {
            en: [
              "Active Mint Authority caps score at 59. Active Freeze Authority caps score at 74. Token-2022 Permanent Delegate caps score at 55. Default Frozen state caps score at 34.",
              "FALQO's own token is evaluated under the exact same rules with zero preferential treatment.",
            ],
            ar: [
              "صلاحية الإصدار النشطة تسقف النتيجة عند 59. صلاحية التجميد النشطة تسقفها عند 74. المفوض الدائم عند 55. الحالة الافتراضية المجمدة عند 34.",
              "تُطبَّق نفس القواعد حرفياً على عملة FALQO دون أي تفضيل.",
            ],
            zh: [
              "活跃的铸造权限将评分上限限制为 59；活跃的冻结权限上限为 74；Token-2022 永久授权人上限为 55；默认冻结状态上限为 34。",
              "FALQO 自身代币也完全遵循同一套规则，没有任何特殊优待。",
            ],
            es: [
              "La autoridad Mint activa limita la puntuación a 59. Freeze activa a 74. Delegado permanente Token-2022 a 55. Estado congelado por defecto a 34.",
              "El propio token de FALQO se evalúa bajo exactamente las mismas reglas, sin trato preferencial.",
            ],
            ru: [
              "Активное право Mint ограничивает оценку до 59. Активное право Freeze — до 74. Постоянный делегат Token-2022 — до 55. Заморозка по умолчанию — до 34.",
              "Собственный токен FALQO оценивается по тем же самым правилам без каких-либо исключений.",
            ],
          },
        },
      ]}
    />
  );
}
