import { createPublicClient } from "@/lib/supabase/public";

export type EnglishArticle = {
  article_id: number;
  title: string;
  summary: string | null;
  body: unknown;
  slug: string;
  updated_at: string;
  published_at: string | null;
  feature_image_path: string | null;
  feature_image_caption: string | null;
  feature_image_credit: string | null;
  category_id: number | null;
};

export type EnglishCard = {
  article_id: number;
  title: string;
  summary: string | null;
  slug: string;
  feature_image_path: string | null;
  published_at: string | null;
};

export async function getEnglishArticle(id: number): Promise<EnglishArticle | null> {
  try {
    const sb = createPublicClient();
    const { data: t } = await sb
      .from("article_translations")
      .select("article_id, title, summary, body, slug, updated_at")
      .eq("article_id", id)
      .eq("lang", "en")
      .eq("is_published", true)
      .maybeSingle();
    if (!t) return null;
    const { data: a } = await sb
      .from("articles")
      .select("published_at, feature_image_path, feature_image_caption, feature_image_credit, category_id")
      .eq("id", id)
      .eq("status", "published")
      .maybeSingle();
    if (!a) return null;
    return { ...(t as object), ...(a as object) } as EnglishArticle;
  } catch {
    return null;
  }
}

const PAGE = 20;

export async function getEnglishList(page: number): Promise<{ items: EnglishCard[]; total: number }> {
  try {
    const from = (Math.max(1, page) - 1) * PAGE;
    const sb = createPublicClient();
    const { data, count } = await sb
      .from("article_translations")
      .select("article_id, title, summary, slug, updated_at", { count: "exact" })
      .eq("lang", "en")
      .eq("is_published", true)
      .order("updated_at", { ascending: false })
      .range(from, from + PAGE - 1);
    const rows = (data ?? []) as { article_id: number; title: string; summary: string | null; slug: string }[];
    if (rows.length === 0) return { items: [], total: count ?? 0 };

    const { data: arts } = await sb
      .from("articles")
      .select("id, published_at, feature_image_path")
      .in("id", rows.map((r) => r.article_id))
      .eq("status", "published");
    const meta = new Map(
      ((arts ?? []) as { id: number; published_at: string | null; feature_image_path: string | null }[]).map((a) => [a.id, a]),
    );
    const items = rows
      .filter((r) => meta.has(r.article_id))
      .map((r) => ({
        ...r,
        feature_image_path: meta.get(r.article_id)?.feature_image_path ?? null,
        published_at: meta.get(r.article_id)?.published_at ?? null,
      }));
    return { items, total: count ?? 0 };
  } catch {
    return { items: [], total: 0 };
  }
}

// বাংলা খবরের পেজে "Read in English" লিংক ও hreflang-এর জন্য
export async function getTranslationSlug(id: number): Promise<string | null> {
  try {
    const { data } = await createPublicClient()
      .from("article_translations")
      .select("slug")
      .eq("article_id", id)
      .eq("lang", "en")
      .eq("is_published", true)
      .maybeSingle();
    return (data?.slug as string | undefined) ?? null;
  } catch {
    return null;
  }
}

export const EN_PAGE_SIZE = PAGE;
