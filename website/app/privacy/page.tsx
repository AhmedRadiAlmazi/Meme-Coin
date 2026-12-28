import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "Privacy Policy — FALQO Radar",
  description: "Draft privacy policy for FALQO Radar read-only analytics.",
};

export default function PrivacyPage() {
  return (
    <StaticInfoPage
      title={{
        en: "Privacy Policy (Draft)",
        ar: "سياسة الخصوصية (مسودة)",
        zh: "隐私政策（草案）",
        es: "Política de privacidad (Borrador)",
        ru: "Политика конфиденциальности (Черновик)",
      }}
      subtitle={{
        en: "No accounts, no private keys, no seed phrases, and no wallet connections.",
        ar: "لا حسابات، لا مفاتيح خاصة، لا عبارات استرداد، ولا ربط للمحافظ.",
        zh: "无需账户、无私钥、无助记词、无需连接钱包。",
        es: "Sin cuentas, sin claves privadas, sin frases semilla y sin conectar wallets.",
        ru: "Без аккаунтов, без приватных ключей, без сид-фраз и без подключения кошельков.",
      }}
      sections={[
        {
          heading: {
            en: "Data We Do Not Collect",
            ar: "بيانات لا نجمعها أبداً",
            zh: "我们绝不收集的数据",
            es: "Datos que nunca recopilamos",
            ru: "Данные, которые мы никогда не собираем",
          },
          body: {
            en: [
              "We never collect wallet private keys, seed phrases, signatures, or personal financial credentials.",
              "Language preferences are stored locally in your browser via localStorage.",
            ],
            ar: [
              "لا نجمع أبداً المفاتيح الخاصة أو عبارات الاسترداد أو التواقيع.",
              "تُحفظ تفضيلات اللغة محلياً داخل متصفحك فقط عبر localStorage.",
            ],
            zh: [
              "我们绝不收集钱包私钥、助记词、签名或任何个人财务凭据。",
              "语言偏好仅通过 localStorage 保存在您的本地浏览器中。",
            ],
            es: [
              "Nunca recopilamos claves privadas, frases semilla, firmas ni credenciales financieras personales.",
              "Las preferencias de idioma se almacenan localmente en tu navegador mediante localStorage.",
            ],
            ru: [
              "Мы никогда не собираем приватные ключи, сид-фразы, подписи или личные финансовые данные.",
              "Выбранный язык сохраняется локально в вашем браузере через localStorage.",
            ],
          },
        },
      ]}
    />
  );
}
