import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

const INK = "#F6F1EA";
const BG = "#110E0C";

export const OG_CATEGORIES = {
  ai: { title: "AI 趨勢", accent: "#8B5CF6" },
  finance: { title: "金融市場", accent: "#10B981" },
  chat: { title: "與 AI 對話", accent: "#3B82F6" },
  live: { title: "即時 X", accent: "#FFB199" },
} as const;

export type OgCategory = keyof typeof OG_CATEGORIES;

let fontData: Buffer | undefined;

function loadFont(): Buffer {
  if (!fontData) {
    fontData = readFileSync(join(process.cwd(), "lib/og/NotoSansTC-400.woff"));
  }
  return fontData;
}

function motif(kind: OgCategory | "site", accent: string) {
  if (kind === "finance") {
    return (
      <div style={{ display: "flex", alignItems: "flex-end", gap: 16, height: 220 }}>
        {[90, 140, 180, 120].map((height) => (
          <div key={height} style={{ width: 36, height, background: height === 180 ? accent : "#10B981", borderRadius: 8 }} />
        ))}
      </div>
    );
  }
  if (kind === "chat") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ width: 280, height: 88, borderRadius: 28, border: `4px solid ${accent}` }} />
        <div style={{ width: 240, height: 72, borderRadius: 24, border: "4px solid #F6F1EA", marginLeft: 48 }} />
      </div>
    );
  }
  if (kind === "live") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ width: 220, height: 48, borderRadius: 12, border: "3px solid #D0C3B6" }} />
          <div style={{ width: 220, height: 48, borderRadius: 12, border: `3px solid ${accent}`, marginLeft: 16 }} />
        </div>
        <div style={{ width: 28, height: 28, borderRadius: 14, background: accent }} />
      </div>
    );
  }
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
      <div style={{ width: 72, height: 72, borderRadius: 36, border: `6px solid ${accent}` }} />
      <div style={{ width: 36, height: 36, borderRadius: 18, border: "4px solid #F6F1EA" }} />
      <div style={{ width: 120, height: 6, background: accent, borderRadius: 3 }} />
    </div>
  );
}

export function renderOgImage(input: {
  title: string;
  kicker: string;
  accent: string;
  motif: OgCategory | "site";
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: BG,
          color: INK,
          fontFamily: "Noto Sans TC",
        }}
      >
        <div
          style={{
            width: 460,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {motif(input.motif, input.accent)}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            paddingRight: 72,
            flex: 1,
          }}
        >
          <div style={{ fontSize: 28, color: input.accent }}>{input.kicker}</div>
          <div style={{ fontSize: 68, lineHeight: 1.25, marginTop: 16 }}>{input.title}</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        {
          name: "Noto Sans TC",
          data: loadFont(),
          weight: 400,
          style: "normal",
        },
      ],
    },
  );
}

export function clipTitle(value: string | null, fallback: string) {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  if (!text) return fallback;
  return text.length > 42 ? `${text.slice(0, 42)}…` : text;
}
