import { searchArticles, PAGE_SIZE } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/site";
import { apiJson, apiOptions, cardJson } from "@/lib/api-v1";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const page = Math.min(10000, Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1));
  if (!q) return apiJson({ items: [], page, per_page: PAGE_SIZE, total: 0 });
  const [listing, categories] = await Promise.all([searchArticles(q, page), getCategories()]);
  return apiJson({
    items: listing.items.map((a) => cardJson(a, categories)),
    page,
    per_page: PAGE_SIZE,
    total: listing.total,
  });
}

export function OPTIONS() {
  return apiOptions();
}
