import { createPublicClient } from "@/lib/supabase/public";
import { getCategories, getSiteSettings } from "@/lib/data/site";
import { absoluteUrl, xmlEscape } from "@/lib/seo";
import { articlePath } from "@/lib/urls";
import { xmlResponse } from "@/lib/rss";

// Google News সাইটম্যাপ: শুধু গত ৪৮ ঘণ্টার খবর
export const revalidate = 300;

export async function GET() {
  const since = new Date(Date.now() - 48 * 3600_000).toISOString();
  let rows: { id: number; title: string; slug: string; category_id: number | null; published_at: string }[] = [];
  try {
    const { data } = await createPublicClient({ revalidate: 300 })
      .from("articles")
      .select("id, title, slug, category_id, published_at")
      .eq("status", "published")
      .gte("published_at", since)
      .order("published_at", { ascending: false })
      .limit(1000);
    rows = (data ?? []) as typeof rows;
  } catch {
    rows = [];
  }

  const [categories, settings] = await Promise.all([getCategories(), getSiteSettings()]);
  const catById = new Map(categories.map((c) => [c.id, c.slug]));

  const urls = rows
    .map(
      (a) => `  <url>
    <loc>${xmlEscape(absoluteUrl(articlePath(a, a.category_id ? catById.get(a.category_id) : null)))}</loc>
    <news:news>
      <news:publication>
        <news:name>${xmlEscape(settings.name)}</news:name>
        <news:language>bn</news:language>
      </news:publication>
      <news:publication_date>${new Date(a.published_at).toISOString()}</news:publication_date>
      <news:title>${xmlEscape(a.title)}</news:title>
    </news:news>
  </url>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>
`;
  return xmlResponse(xml, 300);
}
