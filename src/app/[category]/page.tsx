import type { Metadata } from "next";
import CategoryView from "@/components/site/CategoryView";
import { getCategories } from "@/lib/data/site";
import { categoryPath, safeDecode } from "@/lib/urls";

export const revalidate = 60;

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = safeDecode((await params).category);
  const category = (await getCategories()).find((c) => c.slug === slug);
  if (!category) return { title: "পাওয়া যায়নি", robots: { index: false } };
  return {
    title: category.name,
    description: `${category.name} বিভাগের সর্বশেষ খবর`,
    alternates: { canonical: categoryPath(category.slug) },
  };
}

export default async function CategoryPage({ params }: Props) {
  const slug = safeDecode((await params).category);
  return <CategoryView slug={slug} page={1} />;
}
