import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

// ক্লিক গুনে বিজ্ঞাপনদাতার ঠিকানায় পাঠায়। ঠিকানা শুধু ডাটাবেসে রাখা বিজ্ঞাপন থেকে আসে, ইউআরএল থেকে নয়।
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return new NextResponse("পাওয়া যায়নি", { status: 404 });

  const sb = createPublicClient({ revalidate: false });
  const { data: ad } = await sb.from("ads").select("link_url").eq("id", id).maybeSingle();
  const target = ad?.link_url as string | null | undefined;
  if (!target || !/^https?:\/\//i.test(target)) {
    return new NextResponse("পাওয়া যায়নি", { status: 404 });
  }
  try {
    await sb.rpc("record_ad_event", { p_ad_id: id, p_kind: "click" });
  } catch {
    // গণনা না হলেও পাঠককে নিয়ে যাওয়া হয়
  }
  return NextResponse.redirect(target, 302);
}
