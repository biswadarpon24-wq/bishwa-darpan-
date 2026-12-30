"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isAdminRole, isModeratorRole } from "@/lib/roles";
import { back, intOrNull, str } from "@/lib/actions/helpers";

const STATUSES = ["pending", "approved", "rejected", "spam"];

function returnPath(formData: FormData): string {
  const from = str(formData, "from");
  return STATUSES.includes(from) ? `/admin/comments?status=${from}` : "/admin/comments";
}

export async function moderateCommentAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const path = returnPath(formData);
  if (!isModeratorRole(viewer.role)) back(path, "error", "কমেন্ট মডারেশনের অনুমতি আপনার নেই");

  const id = intOrNull(formData, "id");
  const status = str(formData, "status");
  if (id === null || !STATUSES.includes(status)) back(path, "error", "তথ্য ঠিক নয়");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("comments")
    .update({ status })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) back(path, "error", "হালনাগাদ করা যায়নি");

  revalidatePath("/", "layout");
  back(path, "ok", "কমেন্টের অবস্থা হালনাগাদ হয়েছে");
}

export async function deleteCommentAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const path = returnPath(formData);
  if (!isModeratorRole(viewer.role)) back(path, "error", "কমেন্ট মোছার অনুমতি আপনার নেই");

  const id = intOrNull(formData, "id");
  if (id === null) back(path, "error", "কমেন্ট পাওয়া যায়নি");

  const supabase = await createClient();
  const { error } = await supabase.from("comments").delete().eq("id", id);
  if (error) back(path, "error", "মোছা যায়নি");
  back(path, "ok", "কমেন্ট মুছে ফেলা হয়েছে");
}

export async function saveBannedWordsAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isAdminRole(viewer.role)) back("/admin/comments", "error", "শুধু অ্যাডমিন এই তালিকা বদলাতে পারেন");

  const words = str(formData, "words")
    .split("\n")
    .map((w) => w.trim())
    .filter(Boolean)
    .map((w) => w.slice(0, 60))
    .slice(0, 300);

  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert(
    {
      key: "comments",
      value: { banned_words: words },
      updated_at: new Date().toISOString(),
      updated_by: viewer.id,
    },
    { onConflict: "key" },
  );
  if (error) back("/admin/comments", "error", "সংরক্ষণ করা যায়নি");
  back("/admin/comments", "ok", "নিষিদ্ধ শব্দের তালিকা সংরক্ষিত হয়েছে");
}

export async function dismissReportAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isModeratorRole(viewer.role)) back("/admin/comments", "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  if (id === null) back("/admin/comments", "error", "রিপোর্ট পাওয়া যায়নি");
  const supabase = await createClient();
  await supabase.from("comment_reports").delete().eq("id", id);
  back("/admin/comments", "ok", "রিপোর্টটি সরানো হয়েছে");
}

export async function handleCorrectionAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isModeratorRole(viewer.role)) back("/admin/corrections", "error", "অনুমতি নেই");

  const id = intOrNull(formData, "id");
  const mode = str(formData, "mode");
  if (id === null) back("/admin/corrections", "error", "তথ্য পাওয়া যায়নি");

  const supabase = await createClient();
  if (mode === "delete") {
    await supabase.from("corrections").delete().eq("id", id);
    back("/admin/corrections", "ok", "মুছে ফেলা হয়েছে");
  }
  await supabase
    .from("corrections")
    .update({ status: "handled", handled_by: viewer.id, handled_at: new Date().toISOString() })
    .eq("id", id);
  back("/admin/corrections", "ok", "সমাধান হয়েছে হিসেবে চিহ্নিত");
}
