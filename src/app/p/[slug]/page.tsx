import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import RichText from "@/components/article/RichText";
import { getStaticPage } from "@/lib/data/articles";
import { safeDecode } from "@/lib/urls";

export const revalidate = 300;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = safeDecode((await params).slug);
  const page = await getStaticPage(slug);
  if (!page) return { title: "পেজ পাওয়া যায়নি", robots: { index: false } };
  return { title: page.title, alternates: { canonical: `/p/${slug}` } };
}

export default async function StaticPage({ params }: Props) {
  const slug = safeDecode((await params).slug);
  const page = await getStaticPage(slug);
  if (!page) notFound();

  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl">
        <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold sm:text-4xl">
          {page.title}
        </h1>
        <div className="mt-6">
          <RichText doc={page.body} />
        </div>
      </article>
    </SiteShell>
  );
}
