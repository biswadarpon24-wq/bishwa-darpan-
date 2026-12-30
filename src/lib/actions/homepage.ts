"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isEditorRole } from "@/lib/roles";
import { HOMEPAGE_SLOTS } from "@/lib/homepage-slots";
import { back, intOrNull } from "@/lib/actions/helpers";

const HOME = "/admin/homepage";

export async function saveHomepageAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(HOME, "error", "হোমপেজ সাজানোর অনুমতি আপনার নেই");

  const supabase = await createClient();
  const rows = HOMEPAGE_SLOTS.map((slot) => ({
    slot: slot.key,
    article_id: intOrNull(formData, slot.key),
    updated_by: viewer.id,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase.from("homepage_slots").upsert(rows, { onConflict: "slot" });
  if (error) back(HOME, "error", "সংরক্ষণ করা যায়নি");

  revalidatePath("/", "layout");
  back(HOME, "ok", "হোমপেজ হালনাগাদ হয়েছে");
}

export async function clearBreakingAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(HOME, "error", "অনুমতি নেই");

  const id = intOrNull(formData, "id");
  if (id === null) back(HOME, "error", "খবর পাওয়া যায়নি");

  const supabase = await createClient();
  const { error } = await supabase
    .from("articles")
    .update({ is_breaking: false, breaking_until: null })
    .eq("id", id);
  if (error) back(HOME, "error", "বদলানো যায়নি");

  revalidatePath("/", "layout");
  back(HOME, "ok", "ব্রেকিং বন্ধ করা হয়েছে");
}
