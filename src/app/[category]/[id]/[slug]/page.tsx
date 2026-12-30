import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import StoryCard from "@/components/site/StoryCard";
import ArticleTools from "@/components/site/ArticleTools";
import ViewCounter from "@/components/site/ViewCounter";
import JsonLd from "@/components/site/JsonLd";
import BookmarkButton from "@/components/site/BookmarkButton";
import LiveFeed from "@/components/site/LiveFeed";
import Comments from "@/components/site/Comments";
import ReportError from "@/components/site/ReportError";
import AdSlot from "@/components/site/AdSlot";
import RichText from "@/components/article/RichText";
import { getArticle, getRelated } from "@/lib/data/articles";
import { getAuthor } from "@/lib/data/articles";
import { getTranslationSlug } from "@/lib/data/english";
import { getCategories, getSiteSettings } from "@/lib/data/site";
import { mediaUrl } from "@/lib/media";
import { readingMinutes } from "@/lib/tiptap";
import { formatBnDateTime, toBnNumber } from "@/lib/bangla";
import { articlePath, safeDecode } from "@/lib/urls";
import { absoluteUrl } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export const revalidate = 300;

type Params = { category: string; id: string; slug: string };

async function loadArticle(rawId: string) {
  if (!/^\d{1,12}$/.test(rawId)) return null;
  return getArticle(Number(rawId));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { id } = await params;
  const article = await loadArticle(id);
  if (!article) return { title: "খবর পাওয়া যায়নি", robots: { index: false } };

  const [categories, enSlug] = await Promise.all([getCategories(), getTranslationSlug(article.id)]);
  const cat = categories.find((c) => c.id === article.category_id);
  const path = articlePath(article, cat?.slug);
  const image = mediaUrl(article.feature_image_path);
  const title = article.seo_title || article.title;
  const description = article.seo_description || article.summary || undefined;

  return {
    title,
    description,
    alternates: {
      canonical: path,
      languages: enSlug ? { en: `/en/${article.id}/${encodeURIComponent(enSlug)}` } : undefined,
    },
    openGraph: {
      type: "article",
      title,
      description,
      url: path,
      publishedTime: article.published_at ?? undefined,
      modifiedTime: article.updated_at,
      images: image ? [{ url: image }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: { params: Promise<Params> }) {
  const { category, id: rawId, slug } = await params;
  const article = await loadArticle(rawId);
  if (!article) notFound();

  const [categories, author, related, settings, enSlug] = await Promise.all([
    getCategories(),
    getAuthor(article.author_id),
    getRelated(article.category_id, article.id),
    getSiteSettings(),
    getTranslationSlug(article.id),
  ]);

  const cat = categories.find((c) => c.id === article.category_id);
  const canonicalPath = articlePath(article, cat?.slug);

  // শিরোনাম বা ক্যাটাগরি বদলালেও পুরোনো লিংক নতুন ঠিকানায় চলে যায়
  if ((cat && safeDecode(category) !== cat.slug) || safeDecode(slug) !== article.slug) {
    permanentRedirect(canonicalPath);
  }

  const image = mediaUrl(article.feature_image_path);
  const url = absoluteUrl(canonicalPath);
  const catById = new Map(categories.map((c) => [c.id, c]));
  const logoUrl = mediaUrl(settings.logo_path) ?? absoluteUrl(siteConfig.logo);
  const published = article.published_at;
  const wasUpdated =
    published && new Date(article.updated_at).getTime() - new Date(published).getTime() > 10 * 60_000;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.seo_description || article.summary || undefined,
    image: image ? [image] : undefined,
    datePublished: published ?? undefined,
    dateModified: article.updated_at,
    inLanguage: "bn",
    mainEntityOfPage: url,
    author: author?.full_name
      ? [{ "@type": "Person", name: author.full_name, url: absoluteUrl(`/author/${author.id}`) }]
      : [{ "@type": "Organization", name: settings.name }],
    publisher: {
      "@type": "Organization",
      name: settings.name,
      logo: { "@type": "ImageObject", url: logoUrl },
    },
  };

  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "প্রথম পাতা", item: absoluteUrl("/") },
      ...(cat
        ? [{ "@type": "ListItem", position: 2, name: cat.name, item: absoluteUrl(`/${cat.slug}`) }]
        : []),
    ],
  };

  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl">
        <nav aria-label="পথ" className="no-print text-sm text-muted">
          <Link href="/" className="hover:text-brand">
            প্রথম পাতা
          </Link>
          {cat && (
            <>
              {" › "}
              <Link href={`/${cat.slug}`} className="hover:text-brand">
                {cat.name}
              </Link>
            </>
          )}
        </nav>

        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{article.title}</h1>
        {article.subtitle && <p className="mt-2 text-xl text-muted">{article.subtitle}</p>}

        <p className="mt-3 text-sm text-muted">
          {author?.full_name && (
            <>
              <Link href={`/author/${author.id}`} className="font-medium hover:text-brand">
                {author.full_name}
              </Link>
              {" · "}
            </>
          )}
          {published && <>প্রকাশ: {formatBnDateTime(published)}</>}
          {wasUpdated && <> · হালনাগাদ: {formatBnDateTime(article.updated_at)}</>}
          {" · "}পড়তে {toBnNumber(readingMinutes(article.body))} মিনিট
        </p>

        {enSlug && (
          <p className="no-print mt-2 text-sm">
            <Link href={`/en/${article.id}/${encodeURIComponent(enSlug)}`} lang="en" hrefLang="en" className="underline">
              Read in English
            </Link>
          </p>
        )}

        {article.is_sponsored && (
          <p className="mt-3 inline-block rounded bg-panel px-3 py-1 text-sm font-bold">
            স্পনসরড কনটেন্ট{article.sponsor_name ? ` · ${article.sponsor_name}` : ""}
          </p>
        )}

        <div className="mt-4 space-y-2">
          <ArticleTools url={url} title={article.title} />
          <BookmarkButton articleId={article.id} />
        </div>

        {image && (
          <figure className="mt-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              alt={article.title}
              className="w-full rounded-md"
              fetchPriority="high"
              decoding="async"
            />
            {(article.feature_image_caption || article.feature_image_credit) && (
              <figcaption className="mt-1 text-sm text-muted">
                {[article.feature_image_caption, article.feature_image_credit]
                  .filter(Boolean)
                  .join(" | ")}
              </figcaption>
            )}
          </figure>
        )}

        <div className="mt-4">
          <AdSlot slot="article_top" minHeight={100} />
        </div>

        {article.is_live && <LiveFeed articleId={article.id} />}

        <div className="mt-6">
          <RichText doc={article.body} />
        </div>

        <div className="mt-8">
          <AdSlot slot="article_bottom" minHeight={100} />
        </div>

        {article.tags.length > 0 && (
          <ul className="no-print mt-8 flex flex-wrap gap-2" aria-label="ট্যাগ">
            {article.tags.map((tag) => (
              <li key={tag.id}>
                <Link
                  href={`/tag/${encodeURIComponent(tag.slug)}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-rule px-4 text-sm hover:bg-panel"
                >
                  #{tag.name}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <ViewCounter id={article.id} />

        <div className="no-print mt-10 space-y-6">
          <ReportError articleId={article.id} pageUrl={url} />
          <Comments articleId={article.id} />
        </div>
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related" className="no-print mx-auto mt-12 max-w-6xl">
          <h2 id="related" className="mb-4 border-t-[3px] border-brand pt-2 text-2xl font-bold">
            আরও পড়ুন
          </h2>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <li key={item.id}>
                <StoryCard
                  article={item}
                  href={articlePath(item, item.category_id ? catById.get(item.category_id)?.slug : null)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumb} />
    </SiteShell>
  );
}
