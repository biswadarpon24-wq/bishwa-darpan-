import { NextResponse } from "next/server";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { allowRequest, clientIp, hashValue } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// পোলে ভোট: প্রতি আইপি+ব্রাউজারে প্রতি পোলে একটি ভোট। নিখুঁত ফাঁকিমুক্ত নয়
// (একই ব্যক্তি আলাদা নেটওয়ার্ক বা ব্রাউজার থেকে আবার ভোট দিতে পারেন)।
export async function POST(request: Request) {
  if (!hasAdminClient()) {
    return NextResponse.json({ error: "সুবিধাটি এখনো চালু হয়নি" }, { status: 503 });
  }

  let body: { pollId?: unknown; optionId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "অনুরোধ ঠিক নয়" }, { status: 400 });
  }
  const pollId = Number(body.pollId);
  const optionId = Number(body.optionId);
  if (!Number.isInteger(pollId) || !Number.isInteger(optionId) || pollId <= 0 || optionId <= 0) {
    return NextResponse.json({ error: "অনুরোধ ঠিক নয়" }, { status: 400 });
  }

  const ip = clientIp(request.headers);
  const ua = request.headers.get("user-agent") ?? "";
  if (!(await allowRequest(`vote:${hashValue(ip)}`, 30, 3600))) {
    return NextResponse.json({ error: "অনেক বেশি অনুরোধ" }, { status: 429 });
  }

  const admin = createAdminClient();
  const { data: poll } = await admin
    .from("polls")
    .select("id, is_active, closes_at")
    .eq("id", pollId)
    .maybeSingle();
  if (!poll || !poll.is_active) {
    return NextResponse.json({ error: "পোলটি চালু নেই" }, { status: 404 });
  }
  if (poll.closes_at && new Date(poll.closes_at as string).getTime() < Date.now()) {
    return NextResponse.json({ error: "পোলের সময় শেষ" }, { status: 410 });
  }

  const { data: option } = await admin
    .from("poll_options")
    .select("id")
    .eq("id", optionId)
    .eq("poll_id", pollId)
    .maybeSingle();
  if (!option) return NextResponse.json({ error: "অপশন ঠিক নয়" }, { status: 400 });

  const voter = hashValue(`${ip}|${ua}|${pollId}`);
  const { error } = await admin
    .from("poll_votes")
    .insert({ poll_id: pollId, voter_hash: voter, option_id: optionId });
  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "আপনি এই পোলে আগেই ভোট দিয়েছেন" }, { status: 409 });
    }
    return NextResponse.json({ error: "ভোট গোনা যায়নি" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
