import Link from "next/link";
import SiteShell from "@/components/site/SiteShell";
import StoryCard from "@/components/site/StoryCard";
import SectionHeading from "@/components/site/SectionHeading";
import JsonLd from "@/components/site/JsonLd";
import PollWidget from "@/components/site/PollWidget";
import AdSlot from "@/components/site/AdSlot";
import WidgetsPanel from "@/components/site/WidgetsPanel";
import { getActivePoll } from "@/lib/data/engagement";
import { getHomeData } from "@/lib/data/articles";
import type { ArticleCard } from "@/lib/data/articles";
import { getCategories, getSiteSettings } from "@/lib/data/site";
import { articlePath } from "@/lib/urls";
import { absoluteUrl } from "@/lib/seo";
import { toBnNumber } from "@/lib/bangla";

// হোমপেজ ক্যাশ থেকে আসে, সর্বোচ্চ ৬০ সেকেন্ড পরপর নতুন হয় (প্রকাশ করলে সঙ্গে সঙ্গেও)
export const revalidate = 60;

export default async function HomePage() {
  const [home, categories, settings, poll] = await Promise.all([
    getHomeData(),
    getCategories(),
    getSiteSettings(),
    getActivePoll(),
  ]);

  const catById = new Map(categories.map((c) => [c.id, c]));
  const hrefOf = (a: ArticleCard) =>
    articlePath(a, a.category_id ? catById.get(a.category_id)?.slug : null);
  const nameOf = (a: ArticleCard) =>
    a.category_id ? (catById.get(a.category_id)?.name ?? null) : null;

  return (
    <SiteShell>
      <h1 className="sr-only">{settings.name}</h1>

      {!home.lead ? (
        <p className="py-16 text-center text-lg text-muted">
          এখনো কোনো খবর প্রকাশিত হয়নি। শীঘ্রই আসছে।
        </p>
      ) : (
        <div className="space-y-10">
          <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
            <StoryCard
              article={home.lead}
              href={hrefOf(home.lead)}
              categoryName={nameOf(home.lead)}
              variant="lead"
              priority
            />
            <aside aria-labelledby="most-read" className="h-fit bg-panel p-4">
              <SectionHeading id="most-read">সর্বাধিক পঠিত</SectionHeading>
              <ol className="space-y-3">
                {home.mostRead.map((article, index) => (
                  <li key={article.id} className="flex gap-3">
                    <span className="font-headline text-2xl font-bold text-brand" aria-hidden="true">
                      {toBnNumber(index + 1)}
                    </span>
                    <Link href={hrefOf(article)} className="font-medium hover:text-brand">
                      {article.title}
                    </Link>
                  </li>
                ))}
              </ol>
              {poll && (
                <div className="mt-6">
                  <PollWidget poll={poll} />
                </div>
              )}
              <div className="mt-6">
                <AdSlot slot="home_sidebar" minHeight={250} />
              </div>
              <div className="mt-6">
                <WidgetsPanel />
              </div>
            </aside>
          </div>

          {home.top.length > 0 && (
            <section aria-label="শীর্ষ খবর" className="border-t border-rule pt-6">
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {home.top.map((article) => (
                  <li key={article.id}>
                    <StoryCard article={article} href={hrefOf(article)} categoryName={nameOf(article)} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {home.rest.length > 0 && (
            <section aria-labelledby="latest">
              <SectionHeading id="latest">সর্বশেষ</SectionHeading>
              <ul className="grid gap-x-8 md:grid-cols-2">
                {home.rest.map((article) => (
                  <li key={article.id}>
                    <StoryCard
                      article={article}
                      href={hrefOf(article)}
                      categoryName={nameOf(article)}
                      variant="row"
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {home.blocks.map(({ category, items }) => (
            <section key={category.id} aria-labelledby={`cat-${category.id}`}>
              <SectionHeading id={`cat-${category.id}`} href={`/${category.slug}`}>
                {category.name}
              </SectionHeading>
              <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((article) => (
                  <li key={article.id}>
                    <StoryCard article={article} href={hrefOf(article)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: settings.name,
          url: absoluteUrl("/"),
          inLanguage: "bn",
          potentialAction: {
            "@type": "SearchAction",
            target: `${absoluteUrl("/search")}?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        }}
      />
    </SiteShell>
  );
}
