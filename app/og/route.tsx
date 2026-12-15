import { OG_SIZE, renderOgImage } from "@/lib/og/image";

export const size = OG_SIZE;
export const contentType = "image/png";

export function GET() {
  return renderOgImage({
    title: "Siami Feed",
    kicker: "即時資訊推送與 AI 對話牆",
    accent: "#FFB199",
    motif: "site",
  });
}
