import { NextResponse } from "next/server";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { allowRequest, clientIp, hashValue } from "@/lib/rate-limit";
import { mailConfigured, sendMail, escapeHtml } from "@/lib/mailer";
import { absoluteUrl } from "@/lib/seo";
import { getSiteSettings } from "@/lib/data/site";

export const dynamic = "force-dynamic";

// নিউজলেটারে যোগ দেওয়া: ডাবল অপ্ট-ইন, অর্থাৎ ইমেইলের লিংকে চাপ না দিলে সাবস্ক্রিপশন চালু হয় না
export async function POST(request: Request) {
  if (!hasAdminClient() || !mailConfigured()) {
    return NextResponse.json({ error: "নিউজলেটার এখনো চালু হয়নি" }, { status: 503 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "অনুরোধ ঠিক নয়" }, { status: 400 });
  }
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return NextResponse.json({ error: "সঠিক ইমেইল দিন" }, { status: 400 });
  }

  const key = `news:${hashValue(clientIp(request.headers))}`;
  if (!(await allowRequest(key, 5, 3600))) {
    return NextResponse.json({ error: "অনেক বেশি অনুরোধ। পরে চেষ্টা করুন" }, { status: 429 });
  }

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("subscribers")
    .select("id, status, confirm_token")
    .ilike("email", email)
    .maybeSingle();

  const generic = {
    ok: true,
    message: "ধন্যবাদ। আপনার ইমেইলে একটি যাচাইয়ের লিংক পাঠানো হয়েছে; সেটিতে চাপ দিলে সাবস্ক্রিপশন চালু হবে।",
  };

  if (existing && existing.status === "confirmed") {
    // আগেই সাবস্ক্রাইব করা: ইমেইল আছে কিনা বাইরের কাউকে জানানো হয় না
    return NextResponse.json(generic);
  }

  let token: string;
  if (existing) {
    const { data: updated } = await admin
      .from("subscribers")
      .update({ status: "pending", confirm_token: crypto.randomUUID() })
      .eq("id", existing.id)
      .select("confirm_token")
      .single();
    token = (updated?.confirm_token as string) ?? (existing.confirm_token as string);
  } else {
    const { data: created, error } = await admin
      .from("subscribers")
      .insert({ email })
      .select("confirm_token")
      .single();
    if (error || !created) {
      return NextResponse.json({ error: "সংরক্ষণ করা যায়নি" }, { status: 500 });
    }
    token = created.confirm_token as string;
  }

  const settings = await getSiteSettings();
  const link = absoluteUrl(`/newsletter/confirm?token=${token}`);
  try {
    await sendMail({
      to: email,
      subject: `${settings.name}: নিউজলেটারের জন্য ইমেইল যাচাই করুন`,
      text: `নিউজলেটার চালু করতে এই লিংকে যান: ${link}\n\nআপনি অনুরোধ না করে থাকলে এই ইমেইল উপেক্ষা করুন।`,
      html: `<p>${escapeHtml(settings.name)}-এর নিউজলেটার চালু করতে নিচের লিংকে চাপ দিন:</p><p><a href="${link}">${link}</a></p><p>আপনি অনুরোধ না করে থাকলে এই ইমেইল উপেক্ষা করুন।</p>`,
    });
  } catch {
    return NextResponse.json({ error: "ইমেইল পাঠানো যায়নি। একটু পরে চেষ্টা করুন" }, { status: 502 });
  }

  return NextResponse.json(generic);
}
