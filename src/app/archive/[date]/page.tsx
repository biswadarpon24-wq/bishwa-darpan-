import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import ListingView from "@/components/site/ListingView";
import { getDateListing } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/site";
import { formatBnDate } from "@/lib/bangla";
import { parsePage, withPage } from "@/lib/urls";

type Props = {
  params: Promise<{ date: string }>;
  searchParams: Promise<{ page?: string }>;
};

const valid = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(new Date(`${date}T12:00:00+06:00`).getTime());

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  if (!valid(date)) return { title: "আর্কাইভ", robots: { index: false } };
  return {
    title: `${formatBnDate(new Date(`${date}T12:00:00+06:00`))}-এর খবর`,
    alternates: { canonical: `/archive/${date}` },
  };
}

export default async function ArchiveDatePage({ params, searchParams }: Props) {
  const [{ date }, sp] = await Promise.all([params, searchParams]);
  if (!valid(date)) notFound();

  const page = parsePage(sp.page);
  const [listing, categories] = await Promise.all([getDateListing(date, page), getCategories()]);

  return (
    <SiteShell>
      <ListingView
        title={`${formatBnDate(new Date(`${date}T12:00:00+06:00`))}-এর খবর`}
        listing={listing}
        page={page}
        hrefForPage={(p) => withPage(`/archive/${date}`, p)}
        categories={categories}
        emptyText="এই তারিখে কোনো খবর প্রকাশিত হয়নি।"
        showCount
      />
    </SiteShell>
  );
}
