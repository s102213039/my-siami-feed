import { OG_CATEGORIES, OG_SIZE, renderOgImage, type OgCategory } from "@/lib/og/image";

export const size = OG_SIZE;
export const contentType = "image/png";

export function GET(
  _request: Request,
  context: { params: Promise<{ kind: string }> },
) {
  return context.params.then((params) => {
    const category = OG_CATEGORIES[params.kind as OgCategory];
    if (!category) {
      return new Response("找不到這個分類", { status: 404 });
    }
    return renderOgImage({
      title: category.title,
      kicker: "Siami Feed",
      accent: category.accent,
      motif: params.kind as OgCategory,
    });
  });
}
