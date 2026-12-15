"use client";

import { useEffect } from "react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Page render failed:", error);
  }, [error]);

  const offline = typeof navigator !== "undefined" && !navigator.onLine;

  return (
    <main className="min-h-screen bg-[#080604] px-4 py-16 text-zinc-100">
      <h1 className="text-2xl font-semibold">頁面暫時無法顯示</h1>
      <p className="mt-3 text-sm text-zinc-400">
        {offline
          ? "目前沒有網路連線。恢復連線後再試一次。"
          : "請再試一次。若問題持續，稍後再回來。"}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-[#1a100c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]/40"
      >
        重新載入
      </button>
    </main>
  );
}
