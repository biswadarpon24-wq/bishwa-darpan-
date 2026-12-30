import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

const SOURCES = ["direct", "google", "facebook", "social", "other"];

// পঠন-সংখ্যা বাড়ানো। শুধু প্রকাশিত খবরের জন্য কাজ করে (ডাটাবেসের ফাংশন নিজেই যাচাই করে)।
export async function POST(request: Request) {
  let body: { id?: unknown; source?: unknown };
  try {
    body = (await request.json()) as { id?: unknown; source?: unknown };
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const id = body.id;
  if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
    return new NextResponse(null, { status: 400 });
  }
  const source = typeof body.source === "string" && SOURCES.includes(body.source) ? body.source : "other";
  try {
    await createPublicClient({ revalidate: false }).rpc("increment_article_view_v2", {
      p_article_id: id,
      p_source: source,
    });
  } catch {
    // গণনা না হলেও পাঠকের কোনো ক্ষতি নেই
  }
  return new NextResponse(null, { status: 204 });
}
