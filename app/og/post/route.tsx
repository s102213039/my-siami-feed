import { OG_CATEGORIES, OG_SIZE, clipTitle, renderOgImage, type OgCategory } from "@/lib/og/image";

export const size = OG_SIZE;
export const contentType = "image/png";

export function GET(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get("category");
  const category = kind && kind in OG_CATEGORIES ? OG_CATEGORIES[kind as OgCategory] : null;
  return renderOgImage({
    title: clipTitle(url.searchParams.get("title"), "未命名文章"),
    kicker: category?.title ?? "Siami Feed",
    accent: category?.accent ?? "#FFB199",
    motif: category ? (kind as OgCategory) : "site",
  });
}
