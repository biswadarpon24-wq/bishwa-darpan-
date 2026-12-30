import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

// লাইভ ব্লগের আপডেট। CDN ১৫ সেকেন্ড ক্যাশ রাখে।
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const headers = { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" };
  const { id } = await params;
  const articleId = Number(id);
  if (!Number.isInteger(articleId) || articleId <= 0) {
    return NextResponse.json({ items: [] }, { status: 400 });
  }
  try {
    const { data } = await createPublicClient({ revalidate: false })
      .from("live_updates")
      .select("id, body, created_at")
      .eq("article_id", articleId)
      .order("id", { ascending: false })
      .limit(100);
    return NextResponse.json({ items: data ?? [] }, { headers });
  } catch {
    return NextResponse.json({ items: [] }, { headers });
  }
}
