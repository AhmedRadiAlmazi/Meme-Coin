import type { Metadata } from "next";
import StaticInfoPage from "@/components/StaticInfoPage";

export const metadata: Metadata = {
  title: "About — FALQO Radar",
  description: "Independent, read-only crypto intelligence platform starting on Solana.",
};

export default function AboutPage() {
  return (
    <StaticInfoPage
      title={{
        en: "About FALQO Radar",
        ar: "عن عين الصقر | FALQO Radar",
        zh: "关于 FALQO Radar",
        es: "Acerca de FALQO Radar",
        ru: "О платформе FALQO Radar",
      }}
      subtitle={{
        en: "See Beyond the Hype. Independent blockchain intelligence for everyone.",
        ar: "شاهد ما وراء الضجيج. منصة تحليل مستقلة لبيانات البلوكشين ومؤشرات المخاطر.",
        zh: "穿透炒作，看见真相。面向所有人的独立区块链情报平台。",
        es: "Mira más allá del hype. Inteligencia blockchain independiente para todos.",
        ru: "За пределами хайпа. Независимая блокчейн-аналитика для каждого.",
      }}
      sections={[
        {
          heading: {
            en: "Our Mission",
            ar: "مهمتنا",
            zh: "我们的使命",
            es: "Nuestra misión",
            ru: "Наша миссия",
          },
          body: {
            en: [
              "FALQO Radar started as an internal transparency tool inside the FALQO project and is evolving into an independent, multilingual crypto intelligence platform focused on verifiable on-chain data.",
              "We never require wallet connections, never execute trades, and never sell hype or financial promises.",
            ],
            ar: [
              "بدأت عين الصقر كأداة شفافية داخل مشروع FALQO وتتطور تدريجياً لتصبح منصة تحليل مستقلة متعددة اللغات تركز على البيانات القابلة للتحقق على السلسلة.",
              "لا نطلب ربط المحفظة، ولا ننفذ معاملات، ولا نقدم توصيات شراء أو بيع.",
            ],
            zh: [
              "FALQO Radar 最初是 FALQO 项目内部的透明度工具，正在逐步演进为专注于可验证链上数据的独立多语言加密情报平台。",
              "我们从不要求连接钱包，从不执行交易，也从不兜售炒作或财务承诺。",
            ],
            es: [
              "FALQO Radar comenzó como una herramienta interna de transparencia dentro del proyecto FALQO y está evolucionando hacia una plataforma independiente y multilingüe enfocada en datos verificables en cadena.",
              "Nunca pedimos conectar tu wallet, nunca ejecutamos operaciones y nunca vendemos hype ni promesas financieras.",
            ],
            ru: [
              "FALQO Radar начинался как внутренний инструмент прозрачности внутри проекта FALQO и развивается в независимую мультиязычную платформу аналитики проверяемых ончейн-данных.",
              "Мы никогда не требуем подключения кошелька, не проводим сделки и не продаем хайп или финансовые обещания.",
            ],
          },
        },
      ]}
    />
  );
}
