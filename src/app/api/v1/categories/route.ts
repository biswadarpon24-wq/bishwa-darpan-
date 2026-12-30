import { getCategories } from "@/lib/data/site";
import { apiJson, apiOptions } from "@/lib/api-v1";

export const dynamic = "force-dynamic";

export async function GET() {
  const categories = await getCategories();
  return apiJson({
    categories: categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name, parent_id: c.parent_id })),
  });
}

export function OPTIONS() {
  return apiOptions();
}
