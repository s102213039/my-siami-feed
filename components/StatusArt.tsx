import { InlineSvg } from "@/components/InlineSvg";

const SETS = [
  { kind: "ai", label: "AI 趨勢" },
  { kind: "finance", label: "金融市場" },
  { kind: "chat", label: "與 AI 對話" },
  { kind: "live", label: "即時 X" },
] as const;

const STATE_LABEL = {
  empty: "空狀態",
  loading: "讀取中",
  error: "錯誤",
  missing: "找不到頁面",
} as const;

export type StatusState = keyof typeof STATE_LABEL;

function matchKind(categoryName: string) {
  if (categoryName.includes("即時")) return "live";
  if (categoryName.includes("對話")) return "chat";
  if (categoryName.includes("AI") && categoryName.includes("趨勢")) return "ai";
  if (categoryName.includes("金融")) return "finance";
  return null;
}

export function StatusSet({
  state,
  categoryName = "",
}: {
  state: StatusState;
  categoryName?: string;
}) {
  const kind = matchKind(categoryName);
  const items = kind ? SETS.filter((item) => item.kind === kind) : [...SETS];

  return (
    <div className={`mx-auto grid w-full max-w-3xl grid-cols-1 gap-4 ${items.length > 1 ? "sm:grid-cols-2" : ""}`}>
      {items.map((item) => (
        <InlineSvg
          key={item.kind}
          name={`states/${item.kind}/${state}.svg`}
          title={`${item.label}${STATE_LABEL[state]}`}
          className="illustration-motion mx-auto h-32 w-full max-w-xs text-ink"
        />
      ))}
    </div>
  );
}
