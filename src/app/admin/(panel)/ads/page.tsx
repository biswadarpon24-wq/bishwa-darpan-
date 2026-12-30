import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isAdManagerRole } from "@/lib/roles";
import { toBnNumber, toDhakaInput } from "@/lib/bangla";
import { deleteAdAction, saveAdAction, saveAdsenseClientAction, toggleSlotAction } from "@/lib/actions/ads";
import Flash from "@/components/admin/Flash";
import ImageField from "@/components/admin/ImageField";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "বিজ্ঞাপন" };

type Slot = { key: string; label: string; hint: string | null; is_active: boolean };
type Ad = {
  id: number;
  slot_key: string;
  title: string;
  advertiser: string | null;
  kind: "image" | "adsense" | "affiliate";
  image_path: string | null;
  link_url: string | null;
  alt_text: string | null;
  adsense_slot_id: string | null;
  link_text: string | null;
  weight: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
};

const KIND_LABEL = { image: "ছবির বিজ্ঞাপন", adsense: "Google AdSense", affiliate: "অ্যাফিলিয়েট লিংক" } as const;

function AdFields({ ad, slots }: { ad?: Ad; slots: Slot[] }) {
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={ui.label}>বিজ্ঞাপনের নাম (ভেতরের কাজের জন্য)</label>
          <input name="title" required maxLength={150} defaultValue={ad?.title} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>বিজ্ঞাপনদাতা (ঐচ্ছিক)</label>
          <input name="advertiser" maxLength={120} defaultValue={ad?.advertiser ?? ""} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>জায়গা</label>
          <select name="slot_key" defaultValue={ad?.slot_key ?? "home_sidebar"} className={ui.input}>
            {slots.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={ui.label}>ধরন</label>
          <select name="kind" defaultValue={ad?.kind ?? "image"} className={ui.input}>
            {Object.entries(KIND_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className={ui.muted}>নিচের ঘরগুলোর মধ্যে ধরন অনুযায়ী যেগুলো লাগে শুধু সেগুলো পূরণ করুন।</p>
      <ImageField label="ছবি (ছবির বিজ্ঞাপনের জন্য)" name="image_path" value={ad?.image_path ?? null} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={ui.label}>লিংক (https://…; ছবি ও অ্যাফিলিয়েটের জন্য)</label>
          <input name="link_url" type="url" maxLength={500} defaultValue={ad?.link_url ?? ""} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>ছবির বিকল্প লেখা (alt)</label>
          <input name="alt_text" maxLength={200} defaultValue={ad?.alt_text ?? ""} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>AdSense স্লট আইডি (শুধু সংখ্যা)</label>
          <input name="adsense_slot_id" inputMode="numeric" defaultValue={ad?.adsense_slot_id ?? ""} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>অ্যাফিলিয়েট লিংকের লেখা</label>
          <input name="link_text" maxLength={200} defaultValue={ad?.link_text ?? ""} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>শুরুর সময় (ঢাকা, ঐচ্ছিক)</label>
          <input name="starts_at" type="datetime-local" defaultValue={toDhakaInput(ad?.starts_at)} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>শেষের সময় (ঢাকা, ঐচ্ছিক)</label>
          <input name="ends_at" type="datetime-local" defaultValue={toDhakaInput(ad?.ends_at)} className={ui.input} />
        </div>
        <div>
          <label className={ui.label}>ওজন ১–১০০ (একই জায়গায় একাধিক হলে বেশি ওজনেরটি বেশি আসে)</label>
          <input name="weight" type="number" min={1} max={100} defaultValue={ad?.weight ?? 1} className={ui.input} />
        </div>
      </div>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" name="is_active" defaultChecked={ad?.is_active ?? true} className="h-5 w-5" />
        চালু
      </label>
    </div>
  );
}

export default async function AdsAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isAdManagerRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু বিজ্ঞাপন ব্যবস্থাপক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const since = new Date(Date.now() - 30 * 86400_000).toISOString().slice(0, 10);
  const [{ data: slotRows }, { data: adRows }, { data: statRows }, { data: setting }] = await Promise.all([
    supabase.from("ad_slots").select("key, label, hint, is_active").order("key"),
    supabase.from("ads").select("*").order("id", { ascending: false }).limit(100),
    supabase.from("ad_stats_daily").select("ad_id, impressions, clicks").gte("day", since),
    supabase.from("settings").select("value").eq("key", "ads").maybeSingle(),
  ]);
  const slots = (slotRows ?? []) as Slot[];
  const ads = (adRows ?? []) as Ad[];
  const totals = new Map<number, { imp: number; clk: number }>();
  for (const r of (statRows ?? []) as { ad_id: number; impressions: number; clicks: number }[]) {
    const t = totals.get(r.ad_id) ?? { imp: 0, clk: 0 };
    t.imp += r.impressions;
    t.clk += r.clicks;
    totals.set(r.ad_id, t);
  }
  const client = ((setting?.value as { adsense_client?: string | null } | null)?.adsense_client ?? "") as string;
  const slotLabel = new Map(slots.map((s) => [s.key, s.label]));

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>বিজ্ঞাপন</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <p className={ui.muted}>
        বিজ্ঞাপনের গণনা আনুমানিক (বট বা বারবার রিফ্রেশে বাড়তে পারে), তাই বিজ্ঞাপনদাতাকে সংখ্যা দেখানোর সময় সেটি জানিয়ে রাখুন।
        AdSense বা অন্য বিজ্ঞাপন-নেটওয়ার্কের অনুমোদন নিশ্চিত নয় এবং তাদের নিজস্ব শর্ত আছে।
      </p>

      <section className={`${ui.card} space-y-3`}>
        <h2 className={ui.h2}>Google AdSense পাবলিশার আইডি</h2>
        <form action={saveAdsenseClientAction} className="space-y-3">
          <input name="adsense_client" defaultValue={client} placeholder="ca-pub-1234567890123456" className={ui.input} aria-label="AdSense পাবলিশার আইডি" />
          <SubmitButton className={ui.btnGhost}>সংরক্ষণ</SubmitButton>
        </form>
      </section>

      <section className={`${ui.card} space-y-3`}>
        <h2 className={ui.h2}>বিজ্ঞাপনের জায়গা</h2>
        <ul className="space-y-2">
          {slots.map((s) => (
            <li key={s.key} className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium">{s.label}</p>
                <p className={ui.muted}>{s.hint}</p>
              </div>
              <form action={toggleSlotAction}>
                <input type="hidden" name="key" value={s.key} />
                <input type="hidden" name="active" value={s.is_active ? "0" : "1"} />
                <SubmitButton className={ui.btnGhost}>{s.is_active ? "চালু (বন্ধ করুন)" : "বন্ধ (চালু করুন)"}</SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-3`}>নতুন বিজ্ঞাপন</h2>
        <form action={saveAdAction} className="space-y-4">
          <AdFields slots={slots} />
          <SubmitButton className={ui.btn}>যোগ করুন</SubmitButton>
        </form>
      </section>

      <ul className="space-y-3">
        {ads.length === 0 && <li className={ui.muted}>এখনো কোনো বিজ্ঞাপন নেই।</li>}
        {ads.map((ad) => {
          const t = totals.get(ad.id) ?? { imp: 0, clk: 0 };
          return (
            <li key={ad.id}>
              <details className={ui.card}>
                <summary className="cursor-pointer">
                  <span className="font-bold">{ad.title}</span>{" "}
                  <span className={ui.muted}>
                    · {KIND_LABEL[ad.kind]} · {slotLabel.get(ad.slot_key) ?? ad.slot_key} · {ad.is_active ? "চালু" : "বন্ধ"} · ৩০ দিনে{" "}
                    {toBnNumber(t.imp)} বার দেখা, {toBnNumber(t.clk)} ক্লিক
                  </span>
                </summary>
                <div className="mt-4 space-y-3">
                  <form action={saveAdAction} className="space-y-4">
                    <input type="hidden" name="id" value={ad.id} />
                    <AdFields ad={ad} slots={slots} />
                    <SubmitButton className={ui.btn}>সংরক্ষণ</SubmitButton>
                  </form>
                  <form action={deleteAdAction}>
                    <input type="hidden" name="id" value={ad.id} />
                    <ConfirmSubmit className={ui.btnDanger} message="বিজ্ঞাপন ও তার পরিসংখ্যান মুছে ফেলবেন?">
                      মুছুন
                    </ConfirmSubmit>
                  </form>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
