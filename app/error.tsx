"use client";

import { useEffect } from "react";
import { StatusSet } from "@/components/StatusArt";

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
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center bg-bg px-6 py-16 text-center text-ink">
      <StatusSet state="error" />
      <h1 className="mt-6 text-2xl font-semibold">頁面暫時無法顯示</h1>
      <p className="reading-body mt-3 text-muted">
        {offline
          ? "目前沒有網路連線。恢復連線後再試一次。"
          : "請再試一次。若問題持續，稍後再回來。"}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-full bg-accent-fill px-4 py-2 text-sm font-semibold text-on-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        重新載入
      </button>
    </main>
  );
}
