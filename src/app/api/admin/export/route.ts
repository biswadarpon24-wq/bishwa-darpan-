import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";

export const dynamic = "force-dynamic";

// ব্যাকআপ এক্সপোর্ট। Netlify-র ৬ MB উত্তরের সীমা মানতে ফাইল ভাগ করা হয়:
//   ?part=meta                  ক্যাটাগরি, ট্যাগ, পেজ, সেটিংস, ছবির তালিকা ইত্যাদি
//   ?part=articles&page=১,২,৩…  প্রতি ফাইলে ১০০টি করে খবর
const ARTICLES_PER_FILE = 100;

type Db = Awaited<ReturnType<typeof createClient>>;

const ARTICLE_COLUMNS =
  "id, title, subtitle, slug, summary, body, category_id, author_id, feature_image_path, feature_image_caption, feature_image_credit, status, is_breaking, breaking_until, scheduled_at, published_at, seo_title, seo_description, created_at, updated_at";

async function fetchAll(db: Db, table: string, columns: string, orderBy: string) {
  const rows: unknown[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await db
      .from(table)
      .select(columns)
      .order(orderBy, { ascending: true })
      .range(from, from + size - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < size) break;
  }
  return rows;
}

function download(payload: unknown, name: string): Response {
  const date = new Date().toISOString().slice(0, 10);
  return new Response(JSON.stringify(payload), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="bishwa-darpan-backup-${date}-${name}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function GET(request: Request) {
  const viewer = await getViewer();
  if (!viewer || viewer.needsMfa || !isEditorRole(viewer.role)) {
    return new Response("অনুমতি নেই", { status: 403 });
  }

  const url = new URL(request.url);
  const part = url.searchParams.get("part") ?? "meta";
  const db = await createClient();
  const head = { app: "bishwa-darpan", format_version: 1, exported_at: new Date().toISOString() };

  try {
    if (part === "meta") {
      const tables = {
        categories: await fetchAll(db, "categories", "id, name, slug, parent_id, sort_order, is_active, created_at", "id"),
        tags: await fetchAll(db, "tags", "id, name, slug, created_at", "id"),
        static_pages: await fetchAll(db, "static_pages", "id, slug, title, body, is_published, show_in_footer, sort_order, updated_at", "id"),
        settings: await fetchAll(db, "settings", "key, value, updated_at", "key"),
        homepage_slots: await fetchAll(db, "homepage_slots", "slot, article_id", "slot"),
        media: await fetchAll(db, "media", "id, path, caption, credit, alt, width, height, size_bytes, mime_type, uploaded_by, created_at", "id"),
        profiles: await fetchAll(db, "profiles", "id, full_name, role, is_active", "created_at"),
      };
      return download({ ...head, part: "meta", tables }, "meta");
    }

    if (part === "articles") {
      const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
      const from = (page - 1) * ARTICLES_PER_FILE;
      const { data, error } = await db
        .from("articles")
        .select(ARTICLE_COLUMNS)
        .order("id", { ascending: true })
        .range(from, from + ARTICLES_PER_FILE - 1);
      if (error) throw new Error(error.message);

      const articles = (data ?? []) as unknown as { id: number }[];
      const ids = articles.map((a) => a.id);
      const { data: links } = ids.length
        ? await db.from("article_tags").select("article_id, tag_id").in("article_id", ids)
        : { data: [] };

      return download(
        { ...head, part: `articles-${page}`, tables: { articles, article_tags: links ?? [] } },
        `articles-${page}`,
      );
    }

    return new Response("অজানা অংশ", { status: 400 });
  } catch (error) {
    return new Response(
      `এক্সপোর্ট ব্যর্থ: ${error instanceof Error ? error.message : "অজানা ত্রুটি"}`,
      { status: 500 },
    );
  }
}
