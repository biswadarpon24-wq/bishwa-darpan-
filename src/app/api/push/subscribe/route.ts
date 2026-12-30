import { NextResponse } from "next/server";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { allowRequest, clientIp, hashValue } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// ব্রাউজারের পুশ-সাবস্ক্রিপশন সংরক্ষণ
export async function POST(request: Request) {
  if (!hasAdminClient()) {
    return NextResponse.json({ error: "সুবিধাটি এখনো চালু হয়নি" }, { status: 503 });
  }

  let body: { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "অনুরোধ ঠিক নয়" }, { status: 400 });
  }

  const endpoint = typeof body.endpoint === "string" ? body.endpoint : "";
  const p256dh = typeof body.keys?.p256dh === "string" ? body.keys.p256dh : "";
  const auth = typeof body.keys?.auth === "string" ? body.keys.auth : "";
  if (!/^https:\/\//.test(endpoint) || endpoint.length > 800 || !p256dh || !auth) {
    return NextResponse.json({ error: "সাবস্ক্রিপশন ঠিক নয়" }, { status: 400 });
  }

  const key = `push:${hashValue(clientIp(request.headers))}`;
  if (!(await allowRequest(key, 10, 3600))) {
    return NextResponse.json({ error: "অনেক বেশি অনুরোধ" }, { status: 429 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("push_subscriptions")
    .upsert({ endpoint, p256dh, auth }, { onConflict: "endpoint" });
  if (error) return NextResponse.json({ error: "সংরক্ষণ করা যায়নি" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
