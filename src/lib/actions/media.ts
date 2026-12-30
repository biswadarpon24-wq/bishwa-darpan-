"use server";

import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isEditorRole } from "@/lib/roles";
import { back, intOrNull, str } from "@/lib/actions/helpers";

const MEDIA = "/admin/media";

export async function updateMediaAction(formData: FormData): Promise<void> {
  await requireStaff();
  const id = intOrNull(formData, "id");
  if (id === null) back(MEDIA, "error", "ছবি পাওয়া যায়নি");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("media")
    .update({
      caption: str(formData, "caption").slice(0, 300) || null,
      credit: str(formData, "credit").slice(0, 120) || null,
      alt: str(formData, "alt").slice(0, 300) || null,
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) back(MEDIA, "error", "সংরক্ষণ হয়নি। শুধু আপলোডকারী বা সম্পাদক বদলাতে পারেন");
  back(MEDIA, "ok", "ছবির তথ্য হালনাগাদ হয়েছে");
}

export async function deleteMediaAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(MEDIA, "error", "ছবি মোছার অনুমতি আপনার নেই");

  const id = intOrNull(formData, "id");
  if (id === null) back(MEDIA, "error", "ছবি পাওয়া যায়নি");

  const supabase = await createClient();
  const { data: item } = await supabase
    .from("media")
    .select("path")
    .eq("id", id)
    .maybeSingle();
  if (!item) back(MEDIA, "error", "ছবি পাওয়া যায়নি");

  const { error } = await supabase.from("media").delete().eq("id", id);
  if (error) back(MEDIA, "error", "মোছা যায়নি");
  await supabase.storage.from("media").remove([item.path as string]);

  back(MEDIA, "ok", "ছবি মুছে ফেলা হয়েছে। যেসব খবরে এটি ছিল সেখানে ছবিটি আর দেখা যাবে না");
}
