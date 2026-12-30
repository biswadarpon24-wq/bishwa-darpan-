import { NextResponse } from "next/server";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { allowRequest, clientIp, hashValue } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const METHODS = ["bkash", "nagad", "rocket", "bank", "other"];

// পাঠকের জানানো সহায়তার তথ্য জমা। কোনো টাকা এখানে লেনদেন হয় না;
// অ্যাডমিন নিজের অ্যাকাউন্টে লেনদেন মিলিয়ে হাতে যাচাই করেন।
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
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const amount = Number(body.amount);
  const method = String(body.method ?? "");
  const txn = String(body.txn_id ?? "").trim();
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
    return NextResponse.json({ error: "পরিমাণ ঠিক নয়" }, { status: 400 });
  }
  if (!METHODS.includes(method)) return NextResponse.json({ error: "মাধ্যম বাছুন" }, { status: 400 });
  if (!/^[A-Za-z0-9_\-]{4,60}$/.test(txn)) {
    return NextResponse.json({ error: "লেনদেনের আইডি ৪–৬০ অক্ষরের (ইংরেজি অক্ষর/সংখ্যা) হতে হবে" }, { status: 400 });
  }

  if (!(await allowRequest(`don:${hashValue(clientIp(request.headers))}`, 5, 3600))) {
    return NextResponse.json({ error: "অনেক বেশি অনুরোধ। পরে চেষ্টা করুন" }, { status: 429 });
  }

  const { error } = await createAdminClient()
    .from("donations")
    .insert({
      donor_name: String(body.name ?? "").trim().slice(0, 100) || null,
      amount,
      method,
      txn_id: txn,
      phone: String(body.phone ?? "").trim().slice(0, 30) || null,
      note: String(body.note ?? "").trim().slice(0, 500) || null,
    });
  if (error) {
    return NextResponse.json(
      { error: error.code === "23505" ? "এই লেনদেনের আইডি আগেই জমা হয়েছে" : "জমা দেওয়া যায়নি" },
      { status: error.code === "23505" ? 409 : 500 },
    );
  }
  return NextResponse.json({ ok: true });
}
