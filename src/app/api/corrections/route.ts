import { NextResponse } from "next/server";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { allowRequest, clientIp, hashValue } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// "ভুল রিপোর্ট করুন": পাঠকের পাঠানো সংশোধনের অনুরোধ সম্পাদকের তালিকায় যায়
export async function POST(request: Request) {
  if (!hasAdminClient()) {
    return NextResponse.json({ error: "সুবিধাটি এখনো চালু হয়নি" }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "অনুরোধ ঠিক নয়" }, { status: 400 });
  }

  // লুকানো ঘর: মানুষ এটি পূরণ করে না, বট করে। বটকে সফল দেখিয়ে বিদায় করা হয়।
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const message = String(body.message ?? "").trim();
  if (message.length < 5 || message.length > 2000) {
    return NextResponse.json({ error: "বার্তা ৫ থেকে ২০০০ অক্ষরের মধ্যে লিখুন" }, { status: 400 });
  }
  const contact = String(body.contact ?? "").trim().slice(0, 200) || null;
  const pageUrl = String(body.pageUrl ?? "").slice(0, 500) || null;
  const articleId =
    typeof body.articleId === "number" && Number.isInteger(body.articleId) && body.articleId > 0
      ? body.articleId
      : null;

  const key = `corr:${hashValue(clientIp(request.headers))}`;
  if (!(await allowRequest(key, 5, 3600))) {
    return NextResponse.json({ error: "অনেক বেশি অনুরোধ। পরে চেষ্টা করুন" }, { status: 429 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("corrections")
    .insert({ article_id: articleId, page_url: pageUrl, message, contact });
  if (error) {
    return NextResponse.json({ error: "পাঠানো যায়নি" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
