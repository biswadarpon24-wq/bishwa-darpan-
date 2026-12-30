"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { hasPublishingRole } from "@/lib/roles";
import { back, intOrNull, str } from "@/lib/actions/helpers";

export async function toggleLiveAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const id = intOrNull(formData, "article_id");
  const path = `/admin/articles/${id}/live`;
  if (!hasPublishingRole(viewer.role) || id === null) back("/admin/articles", "error", "অনুমতি নেই");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("articles")
    .update({ is_live: formData.get("on") === "1" })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) back(path, "error", "বদলানো যায়নি। এই খবরে আপনার অনুমতি আছে কিনা দেখুন");

  revalidatePath("/", "layout");
  back(path, "ok", "লাইভ ব্লগের অবস্থা বদলানো হয়েছে");
}

export async function addLiveUpdateAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const id = intOrNull(formData, "article_id");
  const path = `/admin/articles/${id}/live`;
  if (!hasPublishingRole(viewer.role) || id === null) back("/admin/articles", "error", "অনুমতি নেই");

  const body = str(formData, "body");
  if (!body || body.length > 3000) back(path, "error", "আপডেট লিখুন (৩০০০ অক্ষরের মধ্যে)");

  const supabase = await createClient();
  const { error } = await supabase.from("live_updates").insert({ article_id: id, body });
  if (error) back(path, "error", "যোগ করা যায়নি");
  back(path, "ok", "আপডেট যোগ হয়েছে");
}

export async function deleteLiveUpdateAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const id = intOrNull(formData, "id");
  const articleId = intOrNull(formData, "article_id");
  const path = `/admin/articles/${articleId}/live`;
  if (!hasPublishingRole(viewer.role) || id === null || articleId === null) back("/admin/articles", "error", "অনুমতি নেই");

  const supabase = await createClient();
  const { error } = await supabase.from("live_updates").delete().eq("id", id);
  if (error) back(path, "error", "মোছা যায়নি");
  back(path, "ok", "আপডেট মুছে ফেলা হয়েছে");
}
