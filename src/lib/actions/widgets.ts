"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isEditorRole } from "@/lib/roles";
import { back, str } from "@/lib/actions/helpers";

const WIDGETS = "/admin/widgets";

export async function saveWidgetsAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(WIDGETS, "error", "অনুমতি নেই");

  const lat = Number(str(formData, "prayer_lat"));
  const lng = Number(str(formData, "prayer_lng"));
  const method = Number.parseInt(str(formData, "prayer_method"), 10);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) back(WIDGETS, "error", "অক্ষাংশ (latitude) ঠিক নয়");
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) back(WIDGETS, "error", "দ্রাঘিমাংশ (longitude) ঠিক নয়");
  if (!Number.isInteger(method) || method < 0 || method > 99) back(WIDGETS, "error", "পদ্ধতির নম্বর ঠিক নয়");

  const value = {
    show_prayer: formData.get("show_prayer") === "on",
    prayer_label: str(formData, "prayer_label").slice(0, 40) || "ঢাকা",
    prayer_lat: lat,
    prayer_lng: lng,
    prayer_method: method,
    prayer_school: str(formData, "prayer_school") === "0" ? 0 : 1,
    usd_text: str(formData, "usd_text").slice(0, 300),
    weather_text: str(formData, "weather_text").slice(0, 500),
    cricket_text: str(formData, "cricket_text").slice(0, 800),
  };

  const supabase = await createClient();
  const { error } = await supabase
    .from("settings")
    .upsert({ key: "widgets", value, updated_at: new Date().toISOString(), updated_by: viewer.id }, { onConflict: "key" });
  if (error) back(WIDGETS, "error", "সংরক্ষণ করা যায়নি");

  revalidatePath("/", "layout");
  back(WIDGETS, "ok", "উইজেট হালনাগাদ হয়েছে");
}
