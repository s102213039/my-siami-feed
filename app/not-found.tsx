import Link from "next/link";
import { StatusSet } from "@/components/StatusArt";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center bg-bg px-6 py-16 text-center text-ink">
      <StatusSet state="missing" />
      <h1 className="mt-6 text-2xl font-semibold">找不到這個頁面</h1>
      <p className="reading-body mt-3 text-muted">這個網址沒有對應的內容。</p>
      <Link href="/" className="mt-6 text-sm font-medium text-accent">
        回到 Siami Feed
      </Link>
    </main>
  );
}
