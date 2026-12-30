import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

// বিজ্ঞাপনের ইমপ্রেশন গণনা (ক্লিক গণনা হয় /api/ads/click থেকে)
export async function POST(request: Request) {
  let body: { id?: unknown; kind?: unknown };
  try {
    body = await request.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0 || body.kind !== "impression") {
    return new NextResponse(null, { status: 400 });
  }
  try {
    await createPublicClient({ revalidate: false }).rpc("record_ad_event", {
      p_ad_id: id,
      p_kind: "impression",
    });
  } catch {
    // গণনা না হলেও পাঠকের ক্ষতি নেই
  }
  return new NextResponse(null, { status: 204 });
}
