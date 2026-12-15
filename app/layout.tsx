import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { EXPLICIT_THEMES, THEME_STORAGE_KEY } from "@/lib/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const themeBootScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});var allowed=${JSON.stringify(EXPLICIT_THEMES)};if(allowed.indexOf(t)!==-1){document.documentElement.setAttribute("data-theme",t);}else{document.documentElement.removeAttribute("data-theme");}}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL("https://my-siami-feed.vercel.app"),
  title: "Siami Feed",
  description: "即時資訊推送與 AI 對話牆",
  openGraph: {
    title: "Siami Feed",
    description: "即時資訊推送與 AI 對話牆",
    images: [{ url: "/illustrations/og.svg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Siami Feed",
    description: "即時資訊推送與 AI 對話牆",
    images: [{ url: "/illustrations/og.svg", width: 1200, height: 630 }],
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
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        {children}
      </body>
    </html>
  );
}
