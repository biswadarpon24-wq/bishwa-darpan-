import type { Metadata } from "next";
import SiteShell from "@/components/site/SiteShell";
import ListingView from "@/components/site/ListingView";
import { searchArticles } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/site";
import { parsePage, withPage } from "@/lib/urls";

// সার্চের ফল গুগলে ইনডেক্স করার দরকার নেই
export const metadata: Metadata = {
  title: "খুঁজুন",
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export default async function SearchPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const page = parsePage(sp.page);

  const [listing, categories] = await Promise.all([
    q ? searchArticles(q, page) : Promise.resolve({ items: [], total: 0 }),
    getCategories(),
  ]);

  const searchForm = (
    <form action="/search" method="get" role="search" className="mt-4 flex max-w-xl">
      <input
        type="search"
        name="q"
        defaultValue={q}
        aria-label="খবর খুঁজুন"
        placeholder="যা খুঁজছেন লিখুন"
        maxLength={100}
        className="min-h-12 w-full rounded-l-md border border-rule bg-paper px-3 text-base"
      />
      <button
        type="submit"
        className="min-h-12 rounded-r-md bg-brand px-5 text-base font-bold text-on-brand hover:bg-brand-dark"
      >
        খুঁজুন
      </button>
    </form>
  );

  return (
    <SiteShell>
      <ListingView
        title={q ? `"${q}"-এর ফলাফল` : "খুঁজুন"}
        listing={listing}
        page={page}
        hrefForPage={(p) => withPage(`/search?q=${encodeURIComponent(q)}`, p)}
        categories={categories}
        emptyText={q ? "কোনো খবর পাওয়া যায়নি। অন্য শব্দ দিয়ে চেষ্টা করুন।" : "উপরের ঘরে শব্দ লিখে খুঁজুন।"}
        showCount
      >
        {searchForm}
      </ListingView>
    </SiteShell>
  );
}
