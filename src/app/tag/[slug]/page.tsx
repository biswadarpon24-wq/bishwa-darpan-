import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import ListingView from "@/components/site/ListingView";
import { getTagBySlug, getTagListing } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/site";
import { parsePage, safeDecode, withPage } from "@/lib/urls";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = await getTagBySlug(safeDecode((await params).slug));
  if (!tag) return { title: "ট্যাগ পাওয়া যায়নি", robots: { index: false } };
  return {
    title: `ট্যাগ: ${tag.name}`,
    description: `"${tag.name}" ট্যাগের সব খবর`,
    alternates: { canonical: `/tag/${encodeURIComponent(tag.slug)}` },
  };
}

export default async function TagPage({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const tag = await getTagBySlug(safeDecode(slug));
  if (!tag) notFound();

  const page = parsePage(sp.page);
  const [listing, categories] = await Promise.all([
    getTagListing(tag.id, page),
    getCategories(),
  ]);
  const base = `/tag/${encodeURIComponent(tag.slug)}`;

  return (
    <SiteShell>
      <ListingView
        title={`ট্যাগ: ${tag.name}`}
        listing={listing}
        page={page}
        hrefForPage={(p) => withPage(base, p)}
        categories={categories}
        showCount
      />
    </SiteShell>
  );
}
