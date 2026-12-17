import type { Metadata } from "next";
import { headers } from "next/headers";
import FeedSounds from "@/components/audio/FeedSounds";
import "./globals.css";
import "./motion.css";
import { themeBootScript } from "@/lib/theme";

const description = "即時台股新聞、行情與 AI 對話牆。每日彙整金融 RSS，並可針對文章留言。";
const FALLBACK_SITE_URL = "https://my-siami-feed.vercel.app";

function metadataBaseFromEnv() {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) return new URL(FALLBACK_SITE_URL);

  try {
    const url = new URL(raw);
    if (url.protocol === "https:" || url.protocol === "http:") return url;
  } catch {
    return new URL(FALLBACK_SITE_URL);
  }

  return new URL(FALLBACK_SITE_URL);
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
    images: [{ url: "/og", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Siami Feed",
    description,
    images: [{ url: "/og", width: 1200, height: 630 }],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // proxy.ts issues a per-request nonce; reading headers also makes the layout dynamic.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="zh-Hant"
      data-theme="dark"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeBootScript() }} />
        {children}
        <FeedSounds />
      </body>
    </html>
  );
}
