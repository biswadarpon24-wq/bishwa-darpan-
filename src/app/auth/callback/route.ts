import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

// ইমেইলের যাচাই-লিংকে চাপ দিলে এখানে আসে; লগইন-সেশন চালু করে পাঠককে অ্যাকাউন্টে পাঠায়
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextRaw = url.searchParams.get("next") ?? "/account";
  const next = nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/account";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(absoluteUrl(next));
  }
  return NextResponse.redirect(
    absoluteUrl("/account/login?error=" + encodeURIComponent("যাচাইয়ের লিংকটি কাজ করেনি। আবার লগইন বা সাইন-আপ করুন")),
  );
}
