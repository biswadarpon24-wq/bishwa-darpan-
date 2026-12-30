import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAdminRole } from "@/lib/roles";
import { formatBnDateTime, toBnNumber } from "@/lib/bangla";
import { deleteDonationAction, saveSupportSettingsAction, setDonationStatusAction } from "@/lib/actions/donations";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "সহায়তা / দান" };

type Row = {
  id: number;
  donor_name: string | null;
  amount: number;
  method: string;
  txn_id: string;
  phone: string | null;
  note: string | null;
  status: "pending" | "verified" | "rejected";
  created_at: string;
};

const METHOD: Record<string, string> = { bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট", bank: "ব্যাংক", other: "অন্য" };
const STATUS: Record<string, string> = { pending: "যাচাইয়ের অপেক্ষায়", verified: "যাচাই হয়েছে", rejected: "বাতিল" };

export default async function DonationsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isAdminRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const [{ data }, { data: setting }] = await Promise.all([
    supabase
      .from("donations")
      .select("id, donor_name, amount, method, txn_id, phone, note, status, created_at")
      .order("status")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("settings").select("value").eq("key", "support").maybeSingle(),
  ]);
  const rows = (data ?? []) as Row[];
  const info = (setting?.value ?? {}) as { enabled?: boolean; intro?: string; accounts?: string };

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>সহায়তা / দান</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <div className={`${ui.card} space-y-2 text-sm`}>
        <p className="font-bold">এটি কীভাবে কাজ করে (খোলাখুলি)</p>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>এখানে কোনো পেমেন্ট গেটওয়ে নেই। পাঠক আপনার দেওয়া নম্বরে নিজে টাকা পাঠিয়ে লেনদেনের আইডি জানান।</li>
          <li>আপনি নিজের বিকাশ/নগদ/ব্যাংক হিসাবের সঙ্গে মিলিয়ে &quot;যাচাই হয়েছে&quot; চিহ্ন দেন। মেলাতে ভুল হলে দায় আপনার।</li>
          <li>সদস্যপদ, পেওয়াল বা স্বয়ংক্রিয় কিস্তি (সাবস্ক্রিপশন) এই সংস্করণে নেই।</li>
          <li>অর্থ গ্রহণের জন্য আইনি নিবন্ধন, কর ও হিসাবের নিয়ম আপনার বিষয়; প্রযোজ্য হলে পরামর্শ নিন।</li>
        </ul>
      </div>

      <section className={`${ui.card} space-y-3`}>
        <h2 className={ui.h2}>সহায়তা-পেজের তথ্য</h2>
        <form action={saveSupportSettingsAction} className="space-y-3">
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name="enabled" defaultChecked={Boolean(info.enabled)} className="h-5 w-5" />
            /support পেজ চালু (ফুটারে লিংক আছে)
          </label>
          <div>
            <label className={ui.label}>ভূমিকা</label>
            <textarea name="intro" rows={3} maxLength={1000} defaultValue={info.intro ?? ""} className={ui.input} />
          </div>
          <div>
            <label className={ui.label}>কোথায় পাঠাবেন (প্রতি লাইনে একটি, যেমন: বিকাশ (পার্সোনাল): ০১…)</label>
            <textarea name="accounts" rows={4} maxLength={800} defaultValue={info.accounts ?? ""} className={ui.input} />
          </div>
          <SubmitButton className={ui.btn}>সংরক্ষণ</SubmitButton>
        </form>
      </section>

      <ul className="space-y-3">
        {rows.length === 0 && <li className={ui.muted}>এখনো কোনো তথ্য জমা পড়েনি।</li>}
        {rows.map((r) => (
          <li key={r.id} className={`${ui.card} space-y-2`}>
            <p className="font-bold">
              ৳ {toBnNumber(Number(r.amount))} · {METHOD[r.method] ?? r.method} · {r.donor_name || "(নাম নেই)"}
            </p>
            <p className={ui.muted}>
              আইডি: {r.txn_id} · {r.phone ? `ফোন: ${r.phone} · ` : ""}
              {formatBnDateTime(r.created_at)} · {STATUS[r.status]}
            </p>
            {r.note && <p className="whitespace-pre-line text-sm">{r.note}</p>}
            <div className="flex flex-wrap gap-2">
              {r.status !== "verified" && (
                <form action={setDonationStatusAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value="verified" />
                  <SubmitButton className={ui.btn}>যাচাই হয়েছে</SubmitButton>
                </form>
              )}
              {r.status !== "rejected" && (
                <form action={setDonationStatusAction}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="status" value="rejected" />
                  <SubmitButton className={ui.btnGhost}>বাতিল</SubmitButton>
                </form>
              )}
              <form action={deleteDonationAction}>
                <input type="hidden" name="id" value={r.id} />
                <ConfirmSubmit className={ui.btnDanger} message="এই তথ্য মুছে ফেলবেন?">
                  মুছুন
                </ConfirmSubmit>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
