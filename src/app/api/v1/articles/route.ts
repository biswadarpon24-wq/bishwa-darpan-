import { getCategoryListing, getHomeData, PAGE_SIZE } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/site";
import { apiJson, apiOptions, cardJson } from "@/lib/api-v1";

export const dynamic = "force-dynamic";

// ?category=স্লাগ&page=১ : ক্যাটাগরি দিলে সেই ক্যাটাগরির খবর, না দিলে হোমপেজের সর্বশেষ খবর
export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = url.searchParams.get("category");
  const page = Math.min(10000, Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1));
  const categories = await getCategories();

  if (!slug) {
    const home = await getHomeData();
    const items = [home.lead, ...home.top, ...home.rest].filter((a): a is NonNullable<typeof a> => Boolean(a));
    return apiJson({ items: items.map((a) => cardJson(a, categories)), page: 1, per_page: items.length, total: items.length });
  }

  const category = categories.find((c) => c.slug === slug);
  if (!category) return apiJson({ error: "ক্যাটাগরি পাওয়া যায়নি" }, 404);
  const ids = [category.id, ...categories.filter((c) => c.parent_id === category.id).map((c) => c.id)];
  const listing = await getCategoryListing(ids, page);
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
