import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { env } from "@/lib/env";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildWebsiteJsonLd } from "@/lib/seo/jsonld";

const yandexVerification = process.env.NEXT_PUBLIC_YANDEX_VERIFICATION;
const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION;

// Шрифты лежат в репозитории (app/fonts, OFL 1.1): сборка не зависит от Google Fonts.
// Body / UI — Manrope, вариативный 200–800.
const sans = localFont({
  src: "./fonts/manrope.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--ff-sans",
  display: "swap",
  adjustFontFallback: "Arial",
});

// Display — Playfair Display, переименованный в «Reliqua Display» (Reserved Font Name по OFL).
const display = localFont({
  src: "./fonts/reliqua-display.woff2",
  weight: "400 700",
  style: "normal",
  variable: "--ff-display",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: {
    default: "RELIQUA — антикварная галерея: подбор и продажа",
    template: "%s — RELIQUA",
  },
  description:
    "Курируемая антикварная галерея с провенансом и экспертизой: самовары, иконы, фарфор, мебель, монеты, живопись. Подбор и продажа уникальных предметов.",
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "RELIQUA",
  },
  twitter: {
    card: "summary_large_image",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon.svg" }],
  },
  verification: {
    ...(yandexVerification ? { yandex: yandexVerification } : {}),
    ...(googleVerification ? { google: googleVerification } : {}),
  },
};

export const viewport: Viewport = {
  themeColor: "#f4f1ea",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ru"
      className={`${sans.variable} ${display.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg text-ink">
        <JsonLd data={buildWebsiteJsonLd()} />
        {children}
      </body>
    </html>
  );
}
