import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

// কোনো জায়গার চালু বিজ্ঞাপনগুলো। ডাটাবেসের নিয়ম মেয়াদ ও চালু-অবস্থা নিজেই যাচাই করে।
// ক্লায়েন্ট ওজন (weight) অনুযায়ী এলোমেলোভাবে একটি বেছে নেয়।
export async function GET(_request: Request, { params }: { params: Promise<{ slot: string }> }) {
  const headers = { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" };
  const { slot } = await params;
  if (!/^[a-z0-9_]{1,40}$/.test(slot)) {
    return NextResponse.json({ ads: [], adsenseClient: null }, { status: 400 });
  }
  try {
    const sb = createPublicClient({ revalidate: false });
    const [{ data: ads }, { data: setting }] = await Promise.all([
      sb
        .from("ads")
        .select("id, title, kind, image_path, link_url, alt_text, adsense_slot_id, link_text, weight")
        .eq("slot_key", slot)
        .limit(10),
      sb.from("settings").select("value").eq("key", "ads").maybeSingle(),
    ]);
    const client = (setting?.value as { adsense_client?: string } | null)?.adsense_client ?? null;
    return NextResponse.json({ ads: ads ?? [], adsenseClient: client }, { headers });
  } catch {
    return NextResponse.json({ ads: [], adsenseClient: null }, { headers });
  }
}
