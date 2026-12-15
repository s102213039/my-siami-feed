import Link from "next/link";
import { AccentControl } from "@/components/AccentControl";
import { HolidayPrompt } from "@/components/HolidayPrompt";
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
      <nav className="mt-4 flex flex-wrap gap-3 text-sm" aria-label="範例導覽">
        <a href="#today" className="text-accent">今日</a>
        <a href="#archive" className="text-ink">歷史</a>
        <a href="#design" className="text-muted">設計</a>
      </nav>
      <form className="mt-4 grid gap-2" action="#">
        <label className="text-sm">
          名稱
          <input
            name="name"
            defaultValue="範例"
            className="mt-1 w-full rounded-xl border border-line bg-elevated px-3 py-2 text-sm text-ink"
          />
        </label>
        <label className="text-sm">
          分類
          <select className="select-field mt-1 w-full rounded-xl border border-line bg-elevated py-2 pl-3 text-sm text-ink" defaultValue="ai">
            <option value="ai">AI 趨勢</option>
            <option value="finance">金融市場</option>
          </select>
        </label>
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="rounded-full bg-cat-ai px-2 py-0.5 text-[10px] font-medium text-on-cat">AI 趨勢</span>
        <span className="rounded-full bg-cat-finance px-2 py-0.5 text-[10px] font-medium text-on-cat">金融市場</span>
        <span className="rounded-full bg-cat-chat px-2 py-0.5 text-[10px] font-medium text-on-cat">與 AI 對話</span>
      </div>
      <table className="mt-4 w-full border-collapse border border-line text-left text-sm">
        <thead>
          <tr>
            <th className="border border-line px-2 py-1 font-medium">項目</th>
            <th className="border border-line px-2 py-1 font-medium">狀態</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-line px-2 py-1">範例</td>
            <td className="border border-line px-2 py-1 text-muted">啟用</td>
          </tr>
        </tbody>
      </table>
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
          <div className="mt-4">
            <AccentControl />
          </div>
          <HolidayPrompt />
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
