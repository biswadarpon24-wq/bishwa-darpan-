import Link from "next/link";
import { redirect } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import StoryCard from "@/components/site/StoryCard";
import { getViewer } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/data/site";
import { CARD_COLUMNS, type ArticleCard } from "@/lib/data/articles";
import { deleteBookmarkAction, readerLogoutAction, saveFollowsAction } from "@/lib/actions/reader";
import { articlePath } from "@/lib/urls";
import { isStaffRole } from "@/lib/roles";

export const metadata = { title: "আমার অ্যাকাউন্ট", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([getViewer(), searchParams]);
  if (!viewer) redirect("/account/login");

  const supabase = await createClient();
  const categories = await getCategories();
  const catById = new Map(categories.map((c) => [c.id, c]));
  const hrefOf = (a: ArticleCard) =>
    articlePath(a, a.category_id ? catById.get(a.category_id)?.slug : null);

  const [bookmarksRes, historyRes, followsRes] = await Promise.all([
    supabase
      .from("bookmarks")
      .select(`article_id, created_at, articles(${CARD_COLUMNS})`)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("reading_history")
      .select(`article_id, read_at, articles(${CARD_COLUMNS})`)
      .order("read_at", { ascending: false })
      .limit(10),
    supabase.from("follows").select("category_id"),
  ]);

  type Joined = { article_id: number; articles: ArticleCard | ArticleCard[] | null };
  const unwrap = (rows: unknown): ArticleCard[] =>
    ((rows ?? []) as Joined[])
      .map((r) => (Array.isArray(r.articles) ? r.articles[0] : r.articles))
      .filter((a): a is ArticleCard => Boolean(a));

  const bookmarks = unwrap(bookmarksRes.data);
  const history = unwrap(historyRes.data);
  const followed = new Set(((followsRes.data ?? []) as { category_id: number }[]).map((f) => f.category_id));
  const topCategories = categories.filter((c) => c.parent_id === null);

  // ফলো করা ক্যাটাগরির সর্বশেষ খবর
  let feed: ArticleCard[] = [];
  if (followed.size > 0) {
    const { data } = await supabase
      .from("articles")
      .select(CARD_COLUMNS)
      .eq("status", "published")
      .in("category_id", [...followed])
      .order("published_at", { ascending: false })
      .limit(8);
    feed = (data ?? []) as ArticleCard[];
  }

  const btn = "min-h-11 rounded-md border border-rule bg-paper px-4 font-medium hover:bg-panel";

  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-10">
        <div>
          <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold">
            স্বাগতম{viewer.fullName ? `, ${viewer.fullName}` : ""}
          </h1>
          <p className="mt-1 text-sm text-muted">{viewer.email}</p>
          {sp.ok && <p role="status" className="mt-3 rounded-md border border-green-700 bg-green-50 px-4 py-2 text-sm text-green-900">{sp.ok}</p>}
          {sp.error && <p role="alert" className="mt-3 rounded-md border border-brand bg-brand/10 px-4 py-2 text-sm text-brand-dark">{sp.error}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            {isStaffRole(viewer.role) && (
              <Link href="/admin" className={`${btn} inline-flex items-center`}>
                অ্যাডমিন প্যানেল
              </Link>
            )}
            <form action={readerLogoutAction}>
              <button type="submit" className={btn}>
                লগআউট
              </button>
            </form>
          </div>
        </div>

        <section aria-labelledby="follow-title">
          <h2 id="follow-title" className="mb-3 text-2xl font-bold">
            পছন্দের বিভাগ
          </h2>
          <form action={saveFollowsAction} className="space-y-3">
            <ul className="grid gap-1 sm:grid-cols-2">
              {topCategories.map((c) => (
                <li key={c.id}>
                  <label className="flex min-h-11 items-center gap-2">
                    <input type="checkbox" name="category" value={c.id} defaultChecked={followed.has(c.id)} className="h-5 w-5" />
                    {c.name}
                  </label>
                </li>
              ))}
            </ul>
            <button type="submit" className={btn}>
              সংরক্ষণ করুন
            </button>
          </form>
          {feed.length > 0 && (
            <ul className="mt-4">
              {feed.map((a) => (
                <li key={a.id}>
                  <StoryCard article={a} href={hrefOf(a)} variant="row" categoryName={a.category_id ? catById.get(a.category_id)?.name : null} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="bm-title">
          <h2 id="bm-title" className="mb-3 text-2xl font-bold">
            সংরক্ষিত খবর
          </h2>
          {bookmarks.length === 0 ? (
            <p className="text-muted">খবরের পেজ থেকে &quot;খবরটি সংরক্ষণ করুন&quot; চাপলে এখানে জমা হবে।</p>
          ) : (
            <ul>
              {bookmarks.map((a) => (
                <li key={a.id} className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <StoryCard article={a} href={hrefOf(a)} variant="text" categoryName={a.category_id ? catById.get(a.category_id)?.name : null} />
                  </div>
                  <form action={deleteBookmarkAction} className="pt-2">
                    <input type="hidden" name="article_id" value={a.id} />
                    <button type="submit" className="text-sm underline" aria-label={`${a.title} সরান`}>
                      সরান
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="hist-title">
          <h2 id="hist-title" className="mb-3 text-2xl font-bold">
            সম্প্রতি পড়া
          </h2>
          {history.length === 0 ? (
            <p className="text-muted">এখনো কিছু পড়া হয়নি।</p>
          ) : (
            <ul>
              {history.map((a) => (
                <li key={a.id}>
                  <StoryCard article={a} href={hrefOf(a)} variant="text" categoryName={a.category_id ? catById.get(a.category_id)?.name : null} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </SiteShell>
  );
}
