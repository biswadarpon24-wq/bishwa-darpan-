"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isPhotoRole } from "@/lib/roles";
import { parseEmbed } from "@/lib/embed";
import { back, intOrNull, str } from "@/lib/actions/helpers";

const VIDEOS = "/admin/videos";

export async function saveVideoAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isPhotoRole(viewer.role)) back(VIDEOS, "error", "ভিডিও পরিচালনার অনুমতি আপনার নেই");

  const id = intOrNull(formData, "id");
  const title = str(formData, "title");
  const url = str(formData, "url");
  if (!title || title.length > 200) back(VIDEOS, "error", "শিরোনাম দিন (২০০ অক্ষরের মধ্যে)");
  if (!parseEmbed(url)) back(VIDEOS, "error", "শুধু YouTube বা Facebook ভিডিওর লিংক দেওয়া যাবে");

  const row = {
    title,
    url,
    description: str(formData, "description").slice(0, 1000) || null,
    is_published: formData.get("is_published") === "on",
  };
  const supabase = await createClient();
  const { error } =
    id === null
      ? await supabase.from("videos").insert(row)
      : await supabase.from("videos").update(row).eq("id", id);
  if (error) back(VIDEOS, "error", "সংরক্ষণ করা যায়নি");

  revalidatePath("/", "layout");
  back(VIDEOS, "ok", "ভিডিও সংরক্ষিত হয়েছে");
}

export async function deleteVideoAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isPhotoRole(viewer.role)) back(VIDEOS, "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  if (id === null) back(VIDEOS, "error", "ভিডিও পাওয়া যায়নি");

  const supabase = await createClient();
  const { error } = await supabase.from("videos").delete().eq("id", id);
  if (error) back(VIDEOS, "error", "মোছা যায়নি");
  revalidatePath("/", "layout");
  back(VIDEOS, "ok", "ভিডিও মুছে ফেলা হয়েছে");
}
