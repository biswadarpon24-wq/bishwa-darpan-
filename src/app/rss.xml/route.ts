import { createPublicClient } from "@/lib/supabase/public";
import { getCategories, getSiteSettings } from "@/lib/data/site";
import { absoluteUrl } from "@/lib/seo";
import { articlePath } from "@/lib/urls";
import { buildRss, xmlResponse, type RssItem } from "@/lib/rss";

export const revalidate = 300;

export async function GET() {
  const [settings, categories] = await Promise.all([getSiteSettings(), getCategories()]);
  const catById = new Map(categories.map((c) => [c.id, c]));

  let items: RssItem[] = [];
  try {
    const { data } = await createPublicClient({ revalidate: 300 })
      .from("articles")
      .select("id, title, slug, summary, category_id, published_at")
      .eq("status", "published")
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
      title: settings.name,
      link: absoluteUrl("/"),
      selfLink: absoluteUrl("/rss.xml"),
      description: settings.description,
      items,
    }),
  );
}
