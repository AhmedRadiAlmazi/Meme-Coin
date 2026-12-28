import type { Metadata } from "next";
import {
  Space_Grotesk,
  Inter,
  Alexandria,
  IBM_Plex_Sans_Arabic,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display-en",
  weight: ["500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body-en",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const alexandria = Alexandria({
  subsets: ["arabic"],
  variable: "--font-display-ar",
  weight: ["600", "700", "800"],
  display: "swap",
});

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-body-ar",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "FALQO ($FALQ) — Small Falcon. Big Dreams.",
  description:
    "The Cosmic Falcon Experience — Official website, transparency hub, and FALQO Radar token inspector on Solana.",
  icons: {
    icon: "/branding/logo.webp",
    apple: "/branding/logo.png",
  },
  openGraph: {
    title: "FALQO ($FALQ) — Small Falcon. Big Dreams.",
    description:
      "Transparent, community-first Solana meme coin project with a live read-only token inspector (FALQO Radar).",
    images: [{ url: "/branding/banner.webp", width: 1200, height: 675, alt: "FALQO Banner" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FALQO ($FALQ) — Small Falcon. Big Dreams.",
    description:
      "Transparent, community-first Solana meme coin project with a live read-only token inspector.",
    images: ["/branding/banner.webp"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${spaceGrotesk.variable} ${inter.variable} ${alexandria.variable} ${ibmArabic.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
