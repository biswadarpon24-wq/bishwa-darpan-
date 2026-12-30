import { NextResponse } from "next/server";
import { absoluteUrl } from "@/lib/seo";
import { mediaUrl } from "@/lib/media";
import { articlePath } from "@/lib/urls";
import type { ArticleCard } from "@/lib/data/articles";
import type { Category } from "@/lib/data/site";

// শুধু পড়ার (GET) পাবলিক API। অ্যাপ বা অন্য সাইট থেকে ডাকার জন্য CORS খোলা, ক্যাশ ৬০ সেকেন্ড।
export const API_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
};

export function apiJson(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: API_HEADERS });
}

export function apiOptions(): NextResponse {
  return new NextResponse(null, { status: 204, headers: API_HEADERS });
}

export function cardJson(article: ArticleCard, categories: Category[]) {
  const cat = categories.find((c) => c.id === article.category_id);
  return {
    id: article.id,
    title: article.title,
    subtitle: article.subtitle,
    summary: article.summary,
    url: absoluteUrl(articlePath(article, cat?.slug)),
    image: mediaUrl(article.feature_image_path),
    published_at: article.published_at,
    is_sponsored: Boolean(article.is_sponsored),
    category: cat ? { id: cat.id, slug: cat.slug, name: cat.name } : null,
  };
}
