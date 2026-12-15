import Link from "next/link";
import { InlineSvg } from "@/components/InlineSvg";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center bg-bg px-6 py-16 text-center text-ink">
      <InlineSvg name="error.svg" title="找不到頁面" className="illustration-motion h-40 w-full max-w-sm text-ink" />
      <h1 className="mt-6 text-2xl font-semibold">找不到這個頁面</h1>
      <p className="reading-body mt-3 text-muted">這個網址沒有對應的內容。</p>
      <Link href="/" className="mt-6 text-sm font-medium text-accent">
        回到 Siami Feed
      </Link>
    </main>
  );
}
