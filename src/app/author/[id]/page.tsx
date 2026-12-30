import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import ListingView from "@/components/site/ListingView";
import { getAuthor, getAuthorListing } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/site";
import { parsePage, withPage } from "@/lib/urls";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const author = UUID.test(id) ? await getAuthor(id) : null;
  if (!author) return { title: "লেখক পাওয়া যায়নি", robots: { index: false } };
  return {
    title: `${author.full_name ?? "লেখক"}-এর খবর`,
    alternates: { canonical: `/author/${author.id}` },
  };
}

export default async function AuthorPage({ params, searchParams }: Props) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const author = await getAuthor(id);
  if (!author) notFound();

  const page = parsePage(sp.page);
  const [listing, categories] = await Promise.all([
    getAuthorListing(author.id, page),
    getCategories(),
  ]);

  return (
    <SiteShell>
      <ListingView
        title={author.full_name ?? "লেখক"}
        intro="এই লেখকের প্রকাশিত খবর"
        listing={listing}
        page={page}
        hrefForPage={(p) => withPage(`/author/${author.id}`, p)}
        categories={categories}
        showCount
      />
    </SiteShell>
  );
}
