import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import CategoryView from "@/components/site/CategoryView";
import { getCategories } from "@/lib/data/site";
import { categoryPath, safeDecode } from "@/lib/urls";

export const revalidate = 60;

type Props = { params: Promise<{ category: string; n: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: rawSlug, n } = await params;
  const slug = safeDecode(rawSlug);
  const category = (await getCategories()).find((c) => c.slug === slug);
  if (!category) return { title: "পাওয়া যায়নি", robots: { index: false } };
  return {
    title: `${category.name} (পাতা ${n})`,
    alternates: { canonical: categoryPath(category.slug, Number(n) || 1) },
  };
}

export default async function CategoryPageN({ params }: Props) {
  const { category, n } = await params;
  const slug = safeDecode(category);
  const page = Number.parseInt(n, 10);
  if (!Number.isFinite(page) || page < 1 || page > 10000) notFound();
  if (page === 1) permanentRedirect(categoryPath(slug));
  return <CategoryView slug={slug} page={page} />;
}
