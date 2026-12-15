"use client";

import { useEffect } from "react";
import { StatusSet } from "@/components/StatusArt";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center bg-bg px-6 py-16 text-center text-ink">
      <StatusSet state="error" />
      <h1 className="mt-6 text-2xl font-semibold">頁面讀取失敗</h1>
      <p className="reading-body mt-3 text-muted">這次沒有順利載入內容，可以再試一次。</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 rounded-full bg-accent-fill px-4 py-2 text-sm font-semibold text-on-accent"
      >
        再試一次
      </button>
    </main>
  );
}
