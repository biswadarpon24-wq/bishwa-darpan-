import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { getCategories } from "@/lib/data/site";
import { articlePath } from "@/lib/urls";

export const dynamic = "force-dynamic";

// চলমান ব্রেকিং নিউজ। CDN ৩০ সেকেন্ড ক্যাশ রাখে, তাই হাজার পাঠক এলেও ডাটাবেসে চাপ পড়ে না।
export async function GET() {
  const headers = {
    "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
  };
  try {
    const { data } = await createPublicClient({ revalidate: false })
      .from("articles")
      .select("id, title, slug, category_id")
      .eq("status", "published")
      .eq("is_breaking", true)
      .gt("breaking_until", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(5);

    const categories = await getCategories();
    const catById = new Map(categories.map((c) => [c.id, c.slug]));
    const items = ((data ?? []) as { id: number; title: string; slug: string; category_id: number | null }[]).map(
      (a) => ({
        id: a.id,
        title: a.title,
        href: articlePath(a, a.category_id ? catById.get(a.category_id) : null),
      }),
    );
    return NextResponse.json({ items }, { headers });
  } catch {
    return NextResponse.json({ items: [] }, { headers });
  }
}
