import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import EnShell from "@/components/site/EnShell";
import JsonLd from "@/components/site/JsonLd";
import RichText from "@/components/article/RichText";
import { getEnglishArticle } from "@/lib/data/english";
import { getCategories, getSiteSettings } from "@/lib/data/site";
import { mediaUrl } from "@/lib/media";
import { absoluteUrl } from "@/lib/seo";
import { articlePath, safeDecode } from "@/lib/urls";

export const revalidate = 300;

type Params = { id: string; slug: string };

async function load(rawId: string) {
  if (!/^\d{1,12}$/.test(rawId)) return null;
  return getEnglishArticle(Number(rawId));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params;
  const a = await load(id);
  if (!a) return { title: "Not found", robots: { index: false } };
  const categories = await getCategories();
  const cat = categories.find((c) => c.id === a.category_id);
  const bengali = articlePath({ id: a.article_id, slug: "x" }, cat?.slug).replace(/\/x$/, "");
  const image = mediaUrl(a.feature_image_path);
  return {
    title: a.title,
    description: a.summary ?? undefined,
    alternates: {
      canonical: `/en/${a.article_id}/${encodeURIComponent(a.slug)}`,
      languages: { bn: bengali },
    },
    openGraph: { type: "article", title: a.title, description: a.summary ?? undefined, images: image ? [{ url: image }] : undefined },
  };
}

export default async function EnglishArticlePage({ params }: { params: Promise<Params> }) {
  const { id, slug } = await params;
  const a = await load(id);
  if (!a) notFound();
  if (safeDecode(slug) !== a.slug) permanentRedirect(`/en/${a.article_id}/${encodeURIComponent(a.slug)}`);

  const [categories, settings] = await Promise.all([getCategories(), getSiteSettings()]);
  const cat = categories.find((c) => c.id === a.category_id);
  const image = mediaUrl(a.feature_image_path);
  const formatted = a.published_at
    ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Dhaka" }).format(new Date(a.published_at))
    : "";
  const originalHref = articlePath({ id: a.article_id, slug: "x" }, cat?.slug).replace(/\/x$/, "");

  return (
    <EnShell>
      <article className="mx-auto max-w-3xl">
        <h1 className="text-3xl font-bold sm:text-4xl">{a.title}</h1>
        {a.summary && <p className="mt-2 text-xl text-muted">{a.summary}</p>}
        <p className="mt-3 text-sm text-muted">
          {formatted}
          {" · "}
          <Link href={originalHref} lang="bn" className="underline">
            বাংলা মূল খবর
          </Link>
        </p>
        {image && (
          <figure className="mt-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={a.title} className="w-full rounded-md" />
            {(a.feature_image_caption || a.feature_image_credit) && (
              <figcaption className="mt-1 text-sm text-muted">
                {[a.feature_image_caption, a.feature_image_credit].filter(Boolean).join(" | ")}
              </figcaption>
            )}
          </figure>
        )}
        <div className="mt-6">
          <RichText doc={a.body} />
        </div>
      </article>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: a.title,
          inLanguage: "en",
          datePublished: a.published_at ?? undefined,
          dateModified: a.updated_at,
          mainEntityOfPage: absoluteUrl(`/en/${a.article_id}/${encodeURIComponent(a.slug)}`),
          publisher: { "@type": "Organization", name: settings.name },
        }}
      />
    </EnShell>
  );
}
