"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isAdManagerRole } from "@/lib/roles";
import { back, intOrNull, parseDhakaLocal, str } from "@/lib/actions/helpers";

const ADS = "/admin/ads";

export async function saveAdAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isAdManagerRole(viewer.role)) back(ADS, "error", "বিজ্ঞাপন পরিচালনার অনুমতি আপনার নেই");

  const id = intOrNull(formData, "id");
  const kind = str(formData, "kind");
  const title = str(formData, "title");
  const slot = str(formData, "slot_key");
  if (!title || title.length > 150) back(ADS, "error", "বিজ্ঞাপনের নাম দিন (১৫০ অক্ষরের মধ্যে)");
  if (!/^[a-z0-9_]+$/.test(slot)) back(ADS, "error", "জায়গা বাছুন");
  if (!["image", "adsense", "affiliate"].includes(kind)) back(ADS, "error", "ধরন বাছুন");

  const linkUrl = str(formData, "link_url");
  if (linkUrl && !/^https?:\/\//i.test(linkUrl)) back(ADS, "error", "লিংক https:// দিয়ে শুরু হতে হবে");

  const imagePath = str(formData, "image_path") || null;
  const adsenseSlot = str(formData, "adsense_slot_id") || null;
  const linkText = str(formData, "link_text").slice(0, 200) || null;

  if (kind === "image" && (!imagePath || !linkUrl)) back(ADS, "error", "ছবির বিজ্ঞাপনে ছবি ও লিংক দুটোই লাগবে");
  if (kind === "adsense" && (!adsenseSlot || !/^[0-9]+$/.test(adsenseSlot))) {
    back(ADS, "error", "AdSense-এর স্লট আইডি (শুধু সংখ্যা) দিন");
  }
  if (kind === "affiliate" && (!linkUrl || !linkText)) back(ADS, "error", "অ্যাফিলিয়েট বিজ্ঞাপনে লিংক ও লিংকের লেখা লাগবে");

  const startRaw = str(formData, "starts_at");
  const endRaw = str(formData, "ends_at");
  const starts = startRaw ? parseDhakaLocal(startRaw) : null;
  const ends = endRaw ? parseDhakaLocal(endRaw) : null;
  if ((startRaw && !starts) || (endRaw && !ends)) back(ADS, "error", "শুরু/শেষের সময় ঠিক নয়");
  if (starts && ends && ends <= starts) back(ADS, "error", "শেষের সময় শুরুর পরে হতে হবে");

  const weight = Math.min(100, Math.max(1, intOrNull(formData, "weight") ?? 1));

  const row = {
    slot_key: slot,
    title,
    advertiser: str(formData, "advertiser").slice(0, 120) || null,
    kind,
    image_path: kind === "image" ? imagePath : null,
    link_url: kind === "adsense" ? null : linkUrl || null,
    alt_text: str(formData, "alt_text").slice(0, 200) || null,
    adsense_slot_id: kind === "adsense" ? adsenseSlot : null,
    link_text: kind === "affiliate" ? linkText : null,
    weight,
    starts_at: starts ? starts.toISOString() : null,
    ends_at: ends ? ends.toISOString() : null,
    is_active: formData.get("is_active") === "on",
  };

  const supabase = await createClient();
  const { error } =
    id === null
      ? await supabase.from("ads").insert(row)
      : await supabase.from("ads").update(row).eq("id", id);
  if (error) back(ADS, "error", "সংরক্ষণ করা যায়নি। তথ্য ঠিক আছে কিনা দেখুন");

  revalidatePath("/", "layout");
  back(ADS, "ok", "বিজ্ঞাপন সংরক্ষিত হয়েছে");
}

export async function deleteAdAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isAdManagerRole(viewer.role)) back(ADS, "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  if (id === null) back(ADS, "error", "বিজ্ঞাপন পাওয়া যায়নি");
  const supabase = await createClient();
  const { error } = await supabase.from("ads").delete().eq("id", id);
  if (error) back(ADS, "error", "মোছা যায়নি");
  back(ADS, "ok", "বিজ্ঞাপন মুছে ফেলা হয়েছে");
}

export async function toggleSlotAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isAdManagerRole(viewer.role)) back(ADS, "error", "অনুমতি নেই");
  const key = str(formData, "key");
  if (!/^[a-z0-9_]+$/.test(key)) back(ADS, "error", "জায়গা পাওয়া যায়নি");
  const supabase = await createClient();
  const { error } = await supabase
    .from("ad_slots")
    .update({ is_active: formData.get("active") === "1" })
    .eq("key", key);
  if (error) back(ADS, "error", "বদলানো যায়নি");
  back(ADS, "ok", "জায়গার অবস্থা বদলানো হয়েছে");
}

export async function saveAdsenseClientAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isAdManagerRole(viewer.role)) back(ADS, "error", "অনুমতি নেই");

  const client = str(formData, "adsense_client");
  if (client && !/^ca-pub-\d{10,20}$/.test(client)) {
    back(ADS, "error", "AdSense পাবলিশার আইডি ca-pub-১২৩… আকারে হতে হবে (ইংরেজি সংখ্যায়)");
  }
  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert(
    {
      key: "ads",
      value: { adsense_client: client || null },
      updated_at: new Date().toISOString(),
      updated_by: viewer.id,
    },
    { onConflict: "key" },
  );
  if (error) back(ADS, "error", "সংরক্ষণ করা যায়নি");
  back(ADS, "ok", "AdSense আইডি সংরক্ষিত হয়েছে");
}
