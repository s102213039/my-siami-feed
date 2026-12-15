import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const description = "即時台股新聞、行情與 AI 對話牆。每日彙整金融 RSS，並可針對文章留言。";

function metadataBaseFromEnv() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) return undefined;

  try {
    const url = new URL(raw);
    if (url.protocol === "https:" || url.protocol === "http:") return url;
  } catch {
    return undefined;
  }

  return undefined;
}

export const metadata: Metadata = {
  metadataBase: metadataBaseFromEnv(),
  title: {
    default: "Siami Feed",
    template: "%s | Siami Feed",
  },
  description,
  applicationName: "Siami Feed",
  keywords: ["台股", "新聞", "Siami Feed", "股市"],
  openGraph: {
    title: "Siami Feed",
    description,
    locale: "zh_TW",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Siami Feed",
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-Hant"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
