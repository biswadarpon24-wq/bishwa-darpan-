import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import { defaultBoard } from "@/lib/data/widgets";
import { saveWidgetsAction } from "@/lib/actions/widgets";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "উইজেট" };

export default async function WidgetsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isEditorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("value").eq("key", "widgets").maybeSingle();
  const b = { ...defaultBoard, ...((data?.value ?? {}) as Partial<typeof defaultBoard>) };

  return (
    <div className="space-y-5">
      <h1 className={ui.h1}>উইজেট</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <p className={ui.muted}>
        হোমপেজের পাশে দেখানো তথ্য। নামাজের সময় নিজে থেকে আসে। ডলারের দাম, আবহাওয়া ও ক্রিকেটের জন্য এই সংস্করণে স্বয়ংক্রিয় উৎস নেই
        (ফ্রি API-গুলো বাণিজ্যিক সাইটের জন্য প্রযোজ্য নয় বা চাবি/চুক্তি লাগে), তাই আপনারা এখানে লিখলে সেটিই দেখাবে। ফাঁকা রাখলে ঘরটি লুকানো থাকবে।
      </p>

      <form action={saveWidgetsAction} className="space-y-5">
        <section className={`${ui.card} space-y-3`}>
          <h2 className={ui.h2}>নামাজের সময়</h2>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name="show_prayer" defaultChecked={b.show_prayer} className="h-5 w-5" />
            হোমপেজে দেখান
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={ui.label}>শহরের নাম</label>
              <input name="prayer_label" defaultValue={b.prayer_label} maxLength={40} className={ui.input} />
            </div>
            <div>
              <label className={ui.label}>হিসাব-পদ্ধতির নম্বর (ডিফল্ট ১ = করাচি)</label>
              <input name="prayer_method" type="number" defaultValue={b.prayer_method} className={ui.input} />
            </div>
            <div>
              <label className={ui.label}>অক্ষাংশ (latitude)</label>
              <input name="prayer_lat" type="number" step="any" defaultValue={b.prayer_lat} className={ui.input} />
            </div>
            <div>
              <label className={ui.label}>দ্রাঘিমাংশ (longitude)</label>
              <input name="prayer_lng" type="number" step="any" defaultValue={b.prayer_lng} className={ui.input} />
            </div>
            <div>
              <label className={ui.label}>আসরের মাযহাব</label>
              <select name="prayer_school" defaultValue={String(b.prayer_school)} className={ui.input}>
                <option value="1">হানাফি</option>
                <option value="0">শাফেয়ি/অন্য</option>
              </select>
            </div>
          </div>
          <p className={ui.muted}>
            ডিফল্ট মান ঢাকার জন্য দেওয়া। ইসলামিক ফাউন্ডেশনের সময়সূচির সঙ্গে মিলিয়ে দেখে নিন; না মিললে পদ্ধতির নম্বর বদলান।
          </p>
        </section>

        <section className={`${ui.card} space-y-3`}>
          <h2 className={ui.h2}>হাতে লেখা তথ্য</h2>
          <div>
            <label className={ui.label}>ডলারের দাম (যেমন: ১ ইউএস ডলার = ... টাকা, কোথা থেকে নেওয়া)</label>
            <textarea name="usd_text" rows={2} maxLength={300} defaultValue={b.usd_text} className={ui.input} />
          </div>
          <div>
            <label className={ui.label}>আবহাওয়া</label>
            <textarea name="weather_text" rows={3} maxLength={500} defaultValue={b.weather_text} className={ui.input} />
          </div>
          <div>
            <label className={ui.label}>ক্রিকেট স্কোর</label>
            <textarea name="cricket_text" rows={4} maxLength={800} defaultValue={b.cricket_text} className={ui.input} />
          </div>
        </section>

        <SubmitButton className={ui.btn}>সংরক্ষণ করুন</SubmitButton>
      </form>
    </div>
  );
}
