import type { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase/public";
import { getCategories } from "@/lib/data/site";
import { absoluteUrl } from "@/lib/seo";
import { articlePath } from "@/lib/urls";

// সাইটম্যাপ: নতুন খবর প্রকাশের পর সর্বোচ্চ ১৫ মিনিটের মধ্যে যুক্ত হয়
export const revalidate = 900;

type Row = { id: number; slug: string; category_id: number | null; updated_at: string };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "hourly", priority: 1 },
    { url: absoluteUrl("/archive"), changeFrequency: "daily", priority: 0.3 },
    { url: absoluteUrl("/gallery"), changeFrequency: "daily", priority: 0.4 },
    { url: absoluteUrl("/video"), changeFrequency: "daily", priority: 0.4 },
    { url: absoluteUrl("/epaper"), changeFrequency: "daily", priority: 0.4 },
    { url: absoluteUrl("/en"), changeFrequency: "daily", priority: 0.5 },
  ];

  try {
    const sb = createPublicClient({ revalidate: 900 });
    const categories = await getCategories();
    const catById = new Map(categories.map((c) => [c.id, c.slug]));

    categories.forEach((c) =>
      entries.push({ url: absoluteUrl(`/${c.slug}`), changeFrequency: "hourly", priority: 0.8 }),
    );

    const [{ data: pages }, { data: galleries }, { data: videos }, { data: translations }] = await Promise.all([
      sb.from("static_pages").select("slug, updated_at").eq("is_published", true),
      sb.from("galleries").select("slug").eq("is_published", true).limit(500),
      sb.from("videos").select("id, created_at").eq("is_published", true).limit(500),
      sb
        .from("article_translations")
        .select("article_id, slug, updated_at")
        .eq("lang", "en")
        .eq("is_published", true)
        .order("updated_at", { ascending: false })
        .limit(1000),
    ]);

    ((pages ?? []) as { slug: string; updated_at: string }[]).forEach((p) =>
      entries.push({
        url: absoluteUrl(`/p/${p.slug}`),
        lastModified: new Date(p.updated_at),
        changeFrequency: "yearly",
        priority: 0.3,
      }),
    );
    ((galleries ?? []) as { slug: string }[]).forEach((g) =>
      entries.push({ url: absoluteUrl(`/gallery/${g.slug}`), changeFrequency: "monthly", priority: 0.3 }),
    );
    ((videos ?? []) as { id: number; created_at: string }[]).forEach((v) =>
      entries.push({
        url: absoluteUrl(`/video/${v.id}`),
        lastModified: new Date(v.created_at),
        changeFrequency: "monthly",
        priority: 0.3,
      }),
    );
    ((translations ?? []) as { article_id: number; slug: string; updated_at: string }[]).forEach((t) =>
      entries.push({
        url: absoluteUrl(`/en/${t.article_id}/${encodeURIComponent(t.slug)}`),
        lastModified: new Date(t.updated_at),
        changeFrequency: "weekly",
        priority: 0.5,
      }),
    );

    // সর্বশেষ ৫০০০টি খবর (গুগলের এক সাইটম্যাপে সর্বোচ্চ ৫০ হাজার চলে)
    for (let from = 0; from < 5000; from += 1000) {
      const { data } = await sb
        .from("articles")
        .select("id, slug, category_id, updated_at")
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .range(from, from + 999);
      const rows = (data ?? []) as Row[];
      rows.forEach((a) =>
        entries.push({
          url: absoluteUrl(articlePath(a, a.category_id ? catById.get(a.category_id) : null)),
          lastModified: new Date(a.updated_at),
          changeFrequency: "weekly",
          priority: 0.6,
        }),
      );
      if (rows.length < 1000) break;
    }
  } catch {
    // ডাটাবেস না পেলেও অন্তত মূল পেজগুলোর তালিকা দেওয়া হয়
  }

  return entries;
}
