import Link from "next/link";
import { notFound } from "next/navigation";
import ListingView from "@/components/site/ListingView";
import SiteShell from "@/components/site/SiteShell";
import { getCategoryListing } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/site";
import { categoryPath } from "@/lib/urls";

// ক্যাটাগরির যেকোনো পাতা (প্রথম বা পরের পাতা) এখান থেকেই দেখানো হয়
export default async function CategoryView({ slug, page }: { slug: string; page: number }) {
  const categories = await getCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const children = categories.filter((c) => c.parent_id === category.id);
  const listing = await getCategoryListing([category.id, ...children.map((c) => c.id)], page);

  return (
    <SiteShell>
      <ListingView
        title={category.name}
        listing={listing}
        page={page}
        hrefForPage={(p) => categoryPath(category.slug, p)}
        categories={categories}
        emptyText="এই বিভাগে এখনো কোনো খবর প্রকাশিত হয়নি।"
      >
        {children.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="উপবিভাগ">
            {children.map((child) => (
              <li key={child.id}>
                <Link
                  href={`/${child.slug}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-rule px-4 text-sm font-medium hover:bg-panel"
                >
                  {child.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </ListingView>
    </SiteShell>
  );
}
