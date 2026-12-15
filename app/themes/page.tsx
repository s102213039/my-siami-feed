import Link from "next/link";
import { ContrastTable } from "@/components/ContrastTable";
import { GALLERY_THEMES, type GalleryTheme } from "@/lib/galleryThemes";

const LABELS: Record<GalleryTheme, string> = {
  light: "淺色",
  dark: "深色",
  contrast: "高對比",
  aaa: "超高對比",
  paper: "紙張",
  night: "深夜藍",
  christmas: "聖誕午夜",
  lunar: "農曆新年",
};

function ThemeColumn({ theme }: { theme: GalleryTheme }) {
  return (
    <section data-theme={theme} className="min-w-0 bg-bg p-4 text-ink">
      <h2 className="text-xl font-semibold">{LABELS[theme]}</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="rounded-full bg-accent-fill px-4 py-2 text-sm font-semibold text-on-accent">
          主要按鈕
        </button>
        <button type="button" className="rounded-full border border-line px-4 py-2 text-sm text-ink">
          次要按鈕
        </button>
      </div>
      <article className="mt-4 rounded-xl border border-line bg-surface p-4">
        <p className="text-xs font-medium text-accent">範例分類</p>
        <h3 className="mt-2 text-lg font-semibold">卡片標題</h3>
        <p className="reading-body mt-2 text-muted">這段內文用來對照標題、輔助文字和卡片底色。</p>
      </article>
      <ContrastTable theme={theme} />
    </section>
  );
}

export default function ThemesPage() {
  return (
    <main className="min-h-screen bg-bg px-4 py-8 text-ink sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <h1 className="text-2xl font-semibold">主題預覽</h1>
          <p className="mt-2 text-sm text-muted">所有主題並排。每欄有按鈕、卡片，以及實算的文字對比。</p>
          <Link href="/design" className="mt-3 inline-block text-sm text-accent">
            回到設計展示
          </Link>
        </header>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {GALLERY_THEMES.map((theme) => (
            <ThemeColumn key={theme} theme={theme} />
          ))}
        </div>
      </div>
    </main>
  );
}
