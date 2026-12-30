import { createPublicClient } from "@/lib/supabase/public";
import { getCategories, type Category } from "@/lib/data/site";

export const CARD_COLUMNS =
  "id, title, subtitle, summary, slug, category_id, feature_image_path, feature_image_caption, published_at, is_sponsored";

export const PAGE_SIZE = 20;

export type ArticleCard = {
  id: number;
  title: string;
  subtitle: string | null;
  summary: string | null;
  slug: string;
  category_id: number | null;
  feature_image_path: string | null;
  feature_image_caption: string | null;
  published_at: string | null;
  is_sponsored?: boolean;
};

export type TagRef = { id: number; name: string; slug: string };

export type ArticleFull = ArticleCard & {
  body: unknown;
  author_id: string;
  feature_image_credit: string | null;
  is_live: boolean;
  sponsor_name: string | null;
  updated_at: string;
  seo_title: string | null;
  seo_description: string | null;
  tags: TagRef[];
};

export type Listing = { items: ArticleCard[]; total: number };

const empty: Listing = { items: [], total: 0 };

function range(page: number) {
  const from = (Math.max(1, page) - 1) * PAGE_SIZE;
  return [from, from + PAGE_SIZE - 1] as const;
}

function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, "\\$&");
}

// ---------- হোমপেজ ----------

export type HomeData = {
  lead: ArticleCard | null;
  top: ArticleCard[];
  rest: ArticleCard[];
  mostRead: ArticleCard[];
  blocks: { category: Category; items: ArticleCard[] }[];
};

export async function getHomeData(): Promise<HomeData> {
  const nothing: HomeData = { lead: null, top: [], rest: [], mostRead: [], blocks: [] };
  try {
    const sb = createPublicClient();
    // সময় হয়ে যাওয়া শিডিউল-করা খবর এখানেই প্রকাশ হয়ে যায়
    await sb.rpc("publish_due_articles");

    const categories = await getCategories();
    const topCats = categories.filter((c) => c.parent_id === null).slice(0, 6);

    const [slotsRes, latestRes, mostReadRes] = await Promise.all([
      sb.from("homepage_slots").select("slot, article_id"),
      sb
        .from("articles")
        .select(CARD_COLUMNS)
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(40),
      sb.rpc("most_read_articles", { p_days: 2, p_limit: 5 }),
    ]);

    const latest = (latestRes.data ?? []) as ArticleCard[];
    const slots = (slotsRes.data ?? []) as { slot: string; article_id: number | null }[];

    const slotIds = slots.map((s) => s.article_id).filter((v): v is number => v !== null);
    const slotArticles = slotIds.length
      ? (((
          await sb
            .from("articles")
            .select(CARD_COLUMNS)
            .in("id", slotIds)
            .eq("status", "published")
        ).data ?? []) as ArticleCard[])
      : [];

    const byId = new Map<number, ArticleCard>();
    [...latest, ...slotArticles].forEach((a) => byId.set(a.id, a));

    const slotMap = new Map(slots.map((s) => [s.slot, s.article_id]));
    const used = new Set<number>();
    const pick = (slot: string): ArticleCard | null => {
      const id = slotMap.get(slot);
      const article = id ? byId.get(id) : undefined;
      if (article && !used.has(article.id)) {
        used.add(article.id);
        return article;
      }
      return null;
    };
    const leadFixed = pick("lead");
    const topFixed = [1, 2, 3, 4].map((i) => pick(`top_${i}`));

    const takeNext = (): ArticleCard | null => {
      for (const a of latest) {
        if (!used.has(a.id)) {
          used.add(a.id);
          return a;
        }
      }
      return null;
    };

    const lead = leadFixed ?? takeNext();
    const top = topFixed.map((a) => a ?? takeNext()).filter((a): a is ArticleCard => a !== null);
    const rest = latest.filter((a) => !used.has(a.id)).slice(0, 10);

    // সর্বাধিক পঠিত
    const readRows = (mostReadRes.data ?? []) as { article_id: number }[];
    let mostRead: ArticleCard[] = [];
    if (readRows.length > 0) {
      const ids = readRows.map((r) => r.article_id);
      const { data } = await sb
        .from("articles")
        .select(CARD_COLUMNS)
        .in("id", ids)
        .eq("status", "published");
      const map = new Map(((data ?? []) as ArticleCard[]).map((a) => [a.id, a]));
      mostRead = ids.map((id) => map.get(id)).filter((a): a is ArticleCard => Boolean(a));
    }
    if (mostRead.length === 0) mostRead = latest.slice(0, 5);

    // ক্যাটাগরি-ভিত্তিক ব্লক
    const blocks = (
      await Promise.all(
        topCats.map(async (category) => {
          const ids = [
            category.id,
            ...categories.filter((c) => c.parent_id === category.id).map((c) => c.id),
          ];
          const { data } = await sb
            .from("articles")
            .select(CARD_COLUMNS)
            .eq("status", "published")
            .in("category_id", ids)
            .order("published_at", { ascending: false })
            .limit(4);
          return { category, items: (data ?? []) as ArticleCard[] };
        }),
      )
    ).filter((b) => b.items.length > 0);

    return { lead, top, rest, mostRead, blocks };
  } catch {
    return nothing;
  }
}

// ---------- ক্যাটাগরি, ট্যাগ, লেখক, তারিখ, সার্চ ----------

export async function getCategoryListing(
  categoryIds: number[],
  page: number,
): Promise<Listing> {
  try {
    const [from, to] = range(page);
    const { data, count } = await createPublicClient()
      .from("articles")
      .select(CARD_COLUMNS, { count: "exact" })
      .eq("status", "published")
      .in("category_id", categoryIds)
      .order("published_at", { ascending: false })
      .range(from, to);
    return { items: (data ?? []) as ArticleCard[], total: count ?? 0 };
  } catch {
    return empty;
  }
}

export async function getTagBySlug(slug: string): Promise<TagRef | null> {
  try {
    const { data } = await createPublicClient()
      .from("tags")
      .select("id, name, slug")
      .eq("slug", slug)
      .maybeSingle();
    return (data as TagRef | null) ?? null;
  } catch {
    return null;
  }
}

export async function getTagListing(tagId: number, page: number): Promise<Listing> {
  try {
    const [from, to] = range(page);
    const { data, count } = await createPublicClient()
      .from("articles")
      .select(`${CARD_COLUMNS}, article_tags!inner(tag_id)`, { count: "exact" })
      .eq("status", "published")
      .eq("article_tags.tag_id", tagId)
      .order("published_at", { ascending: false })
      .range(from, to);
    return { items: (data ?? []) as unknown as ArticleCard[], total: count ?? 0 };
  } catch {
    return empty;
  }
}

export async function getAuthor(id: string): Promise<{ id: string; full_name: string | null } | null> {
  try {
    const { data } = await createPublicClient()
      .from("authors")
      .select("id, full_name")
      .eq("id", id)
      .maybeSingle();
    return (data as { id: string; full_name: string | null } | null) ?? null;
  } catch {
    return null;
  }
}

export async function getAuthorListing(authorId: string, page: number): Promise<Listing> {
  try {
    const [from, to] = range(page);
    const { data, count } = await createPublicClient()
      .from("articles")
      .select(CARD_COLUMNS, { count: "exact" })
      .eq("status", "published")
      .eq("author_id", authorId)
      .order("published_at", { ascending: false })
      .range(from, to);
    return { items: (data ?? []) as ArticleCard[], total: count ?? 0 };
  } catch {
    return empty;
  }
}

export async function getDateListing(date: string, page: number): Promise<Listing> {
  try {
    const start = new Date(`${date}T00:00:00+06:00`);
    if (Number.isNaN(start.getTime())) return empty;
    const end = new Date(start.getTime() + 24 * 3600_000);
    const [from, to] = range(page);
    const { data, count } = await createPublicClient()
      .from("articles")
      .select(CARD_COLUMNS, { count: "exact" })
      .eq("status", "published")
      .gte("published_at", start.toISOString())
      .lt("published_at", end.toISOString())
      .order("published_at", { ascending: false })
      .range(from, to);
    return { items: (data ?? []) as ArticleCard[], total: count ?? 0 };
  } catch {
    return empty;
  }
}

export async function searchArticles(q: string, page: number): Promise<Listing> {
  const terms = q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5)
    .map((t) => t.slice(0, 50));
  if (terms.length === 0) return empty;

  try {
    const [from, to] = range(page);
    let query = createPublicClient()
      .from("articles")
      .select(CARD_COLUMNS, { count: "exact" })
      .eq("status", "published");
    for (const term of terms) {
      query = query.ilike("search_text", `%${escapeLike(term)}%`);
    }
    const { data, count } = await query
      .order("published_at", { ascending: false })
      .range(from, to);
    return { items: (data ?? []) as ArticleCard[], total: count ?? 0 };
  } catch {
    return empty;
  }
}

// ---------- একটি খবর ----------

export async function getArticle(id: number): Promise<ArticleFull | null> {
  try {
    const { data } = await createPublicClient()
      .from("articles")
      .select(
        `${CARD_COLUMNS}, body, author_id, feature_image_credit, is_live, sponsor_name, updated_at, seo_title, seo_description, article_tags(tags(id, name, slug))`,
      )
      .eq("id", id)
      .eq("status", "published")
      .maybeSingle();
    if (!data) return null;
    const row = data as unknown as ArticleFull & {
      article_tags?: { tags: TagRef | null }[];
    };
    const tags = (row.article_tags ?? [])
      .map((t) => t.tags)
      .filter((t): t is TagRef => Boolean(t));
    return { ...row, tags };
  } catch {
    return null;
  }
}

export async function getRelated(
  categoryId: number | null,
  excludeId: number,
): Promise<ArticleCard[]> {
  if (categoryId === null) return [];
  try {
    const { data } = await createPublicClient()
      .from("articles")
      .select(CARD_COLUMNS)
      .eq("status", "published")
      .eq("category_id", categoryId)
      .neq("id", excludeId)
      .order("published_at", { ascending: false })
      .limit(4);
    return (data ?? []) as ArticleCard[];
  } catch {
    return [];
  }
}

// ---------- স্ট্যাটিক পেজ ----------

export async function getStaticPage(
  slug: string,
): Promise<{ title: string; body: unknown; updated_at: string } | null> {
  try {
    const { data } = await createPublicClient()
      .from("static_pages")
      .select("title, body, updated_at")
      .eq("slug", slug)
      .maybeSingle();
    return (data as { title: string; body: unknown; updated_at: string } | null) ?? null;
  } catch {
    return null;
  }
}
