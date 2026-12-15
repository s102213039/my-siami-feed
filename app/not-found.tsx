import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#080604] px-4 py-16 text-zinc-100">
      <h1 className="text-2xl font-semibold">找不到這個頁面</h1>
      <p className="mt-3 text-sm text-zinc-400">這個網址沒有對應的內容。</p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-[#1a100c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]/40"
      >
        回到 Siami Feed
      </Link>
    </main>
  );
}
