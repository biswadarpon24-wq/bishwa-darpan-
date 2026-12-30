"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isEditorRole } from "@/lib/roles";
import { back, intOrNull } from "@/lib/actions/helpers";

const EPAPER = "/admin/epaper";

// ব্রাউজার থেকে PDF আপলোড হয়ে যাওয়ার পরে তথ্য সংরক্ষণ
export async function createEpaperAction(input: {
  date: string;
  title: string;
  pdfPath: string;
  coverPath: string | null;
}): Promise<{ ok: boolean; error?: string }> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) return { ok: false, error: "ই-পেপার পরিচালনার অনুমতি আপনার নেই" };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { ok: false, error: "তারিখ ঠিক নয়" };
  const title = (input.title ?? "").trim();
  if (!title || title.length > 200) return { ok: false, error: "শিরোনাম দিন (২০০ অক্ষরের মধ্যে)" };
  if (!input.pdfPath || input.pdfPath.length > 300 || !input.pdfPath.endsWith(".pdf")) {
    return { ok: false, error: "PDF ফাইল পাওয়া যায়নি" };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("epapers").insert({
    edition_date: input.date,
    title,
    pdf_path: input.pdfPath,
    cover_path: input.coverPath || null,
    is_published: false,
  });
  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? "এই তারিখের সংস্করণ আগেই আছে" : "সংরক্ষণ করা যায়নি",
    };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleEpaperAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(EPAPER, "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  if (id === null) back(EPAPER, "error", "সংস্করণ পাওয়া যায়নি");
  const supabase = await createClient();
  const { error } = await supabase
    .from("epapers")
    .update({ is_published: formData.get("publish") === "1" })
    .eq("id", id);
  if (error) back(EPAPER, "error", "বদলানো যায়নি");
  revalidatePath("/", "layout");
  back(EPAPER, "ok", "অবস্থা বদলানো হয়েছে");
}

export async function deleteEpaperAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back(EPAPER, "error", "অনুমতি নেই");
  const id = intOrNull(formData, "id");
  if (id === null) back(EPAPER, "error", "সংস্করণ পাওয়া যায়নি");

  const supabase = await createClient();
  const { data: row } = await supabase.from("epapers").select("pdf_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("epapers").delete().eq("id", id);
  if (error) back(EPAPER, "error", "মোছা যায়নি");
  if (row?.pdf_path) await supabase.storage.from("epaper").remove([row.pdf_path as string]);
  revalidatePath("/", "layout");
  back(EPAPER, "ok", "সংস্করণ মুছে ফেলা হয়েছে");
}
