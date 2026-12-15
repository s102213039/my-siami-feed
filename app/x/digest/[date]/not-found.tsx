import Link from 'next/link';

export default function DigestNotFound() {
  return (
    <main className="min-h-screen bg-[#080604] px-4 py-10 text-zinc-100">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold text-zinc-50">找不到摘要</h1>
        <p className="mt-3 text-sm text-zinc-400">日期要是台北時間的 YYYY-MM-DD。</p>
        <Link href="/" className="mt-6 inline-block text-sm font-medium text-[#ff7447]">
          回到即時 X
        </Link>
      </div>
    </main>
  );
}
