import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Terms of Use & Risk Disclaimer — FALQO Radar",
  description: "Terms of use and non-advisory disclaimer for FALQO Radar.",
};

export default function TermsPage() {
  return (
    <StaticInfoPage
      title={{
        en: "Terms of Use & Risk Disclaimer (Draft)",
        ar: "شروط الاستخدام وإخلاء المسؤولية (مسودة)",
        zh: "使用条款与风险免责声明（草案）",
        es: "Términos de uso y exención de responsabilidad (Borrador)",
        ru: "Условия использования и отказ от ответственности (Черновик)",
      }}
      subtitle={{
        en: "Informational tool only — not financial, legal, or investment advice.",
        ar: "أداة معلوماتية فقط — ليست استشارة مالية أو قانونية أو استثمارية.",
        zh: "仅供信息参考的工具 — 不构成财务、法律或投资建议。",
        es: "Herramienta solo informativa — no es asesoramiento financiero, legal ni de inversión.",
        ru: "Только информационный инструмент — не является финансовым, юридическим или инвестиционным советом.",
      }}
      sections={[
        {
          heading: {
            en: "No Guarantee of Accuracy or Safety",
            ar: "عدم ضمان الدقة أو الأمان المطلق",
            zh: "不保证绝对准确性或安全性",
            es: "Sin garantía de exactitud o seguridad",
            ru: "Нет гарантии точности или безопасности",
          },
          body: {
            en: [
              "On-chain and market data come from third-party APIs and public RPC nodes and may be delayed, incomplete, or inconsistent.",
              "Always verify critical information independently before interacting with any digital asset.",
            ],
            ar: [
              "تأتي بيانات السلسلة والسوق من جهات خارجية وقد تكون متأخرة أو ناقصة أو متباينة.",
              "تحقق دائماً من المعلومات المهمة بشكل مستقل قبل التفاعل مع أي أصل رقمي.",
            ],
            zh: [
              "链上和市场数据来自第三方 API 及公共 RPC 节点，可能存在延迟、不完整或不一致的情况。",
              "在与任何数字资产交互前，请务必独立核实关键信息。",
            ],
            es: [
              "Los datos en cadena y de mercado provienen de APIs de terceros y nodos RPC públicos y pueden estar retrasados, incompletos o ser inconsistentes.",
              "Verifica siempre de forma independiente la información crítica antes de interactuar con cualquier activo digital.",
            ],
            ru: [
              "Ончейн- и рыночные данные поступают от сторонних API и публичных RPC-нод и могут быть задержанными, неполными или противоречивыми.",
              "Всегда самостоятельно проверяйте важную информацию перед взаимодействием с любым цифровым активом.",
            ],
          },
        },
      ]}
    />
  );
}
