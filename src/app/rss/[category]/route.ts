import { createPublicClient } from "@/lib/supabase/public";
import { getCategories, getSiteSettings } from "@/lib/data/site";
import { absoluteUrl } from "@/lib/seo";
import { articlePath, safeDecode } from "@/lib/urls";
import { buildRss, xmlResponse, type RssItem } from "@/lib/rss";

export const revalidate = 300;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ category: string }> },
) {
  const slug = safeDecode((await params).category);
  const [settings, categories] = await Promise.all([getSiteSettings(), getCategories()]);
  const category = categories.find((c) => c.slug === slug);
  if (!category) return new Response("পাওয়া যায়নি", { status: 404 });

  const ids = [category.id, ...categories.filter((c) => c.parent_id === category.id).map((c) => c.id)];
  const catById = new Map(categories.map((c) => [c.id, c]));

  let items: RssItem[] = [];
  try {
    const { data } = await createPublicClient({ revalidate: 300 })
      .from("articles")
      .select("id, title, slug, summary, category_id, published_at")
      .eq("status", "published")
      .in("category_id", ids)
      .order("published_at", { ascending: false })
      .limit(30);
    items = (
      (data ?? []) as {
        id: number;
        title: string;
        slug: string;
        summary: string | null;
        category_id: number | null;
        published_at: string;
      }[]
    ).map((a) => {
      const cat = a.category_id ? catById.get(a.category_id) : undefined;
      const link = absoluteUrl(articlePath(a, cat?.slug));
      return {
        title: a.title,
        link,
        guid: link,
        pubDate: new Date(a.published_at),
        description: a.summary,
        category: cat?.name,
      };
    });
  } catch {
    items = [];
  }

  return xmlResponse(
    buildRss({
      title: `${category.name} | ${settings.name}`,
      link: absoluteUrl(`/${category.slug}`),
      selfLink: absoluteUrl(`/rss/${category.slug}`),
      description: `${category.name} বিভাগের সর্বশেষ খবর`,
      items,
    }),
  );
}
