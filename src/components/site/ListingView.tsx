import StoryCard from "@/components/site/StoryCard";
import Pagination from "@/components/site/Pagination";
import type { Listing } from "@/lib/data/articles";
import type { Category } from "@/lib/data/site";
import { PAGE_SIZE } from "@/lib/data/articles";
import { articlePath } from "@/lib/urls";
import { toBnNumber } from "@/lib/bangla";

// ক্যাটাগরি, ট্যাগ, লেখক, তারিখ ও সার্চের তালিকা-পেজের সাধারণ চেহারা
export default function ListingView({
  title,
  intro,
  listing,
  page,
  hrefForPage,
  categories,
  emptyText = "এখানে এখনো কোনো খবর নেই।",
  showCount = false,
  children,
}: {
  title: string;
  intro?: string;
  listing: Listing;
  page: number;
  hrefForPage: (page: number) => string;
  categories: Category[];
  emptyText?: string;
  showCount?: boolean;
  children?: React.ReactNode;
}) {
  const catById = new Map(categories.map((c) => [c.id, c]));
  const totalPages = Math.max(1, Math.ceil(listing.total / PAGE_SIZE));

  return (
    <div>
      <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold sm:text-4xl">{title}</h1>
      {intro && <p className="mt-2 text-muted">{intro}</p>}
      {showCount && listing.total > 0 && (
        <p className="mt-2 text-sm text-muted">মোট {toBnNumber(listing.total)}টি খবর</p>
      )}
      {children}

      {listing.items.length === 0 ? (
        <p className="mt-6 text-muted">{emptyText}</p>
      ) : (
        <ul className="mt-6 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {listing.items.map((article, index) => {
            const cat = article.category_id ? catById.get(article.category_id) : undefined;
            return (
              <li key={article.id}>
                <StoryCard
                  article={article}
                  href={articlePath(article, cat?.slug)}
                  categoryName={cat?.name}
                  priority={index < 2}
                />
              </li>
            );
          })}
        </ul>
      )}

      <Pagination page={page} totalPages={totalPages} href={hrefForPage} />
    </div>
  );
}
