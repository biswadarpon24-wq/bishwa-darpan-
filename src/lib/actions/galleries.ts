"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isPhotoRole } from "@/lib/roles";
import { isValidCategorySlug } from "@/lib/slug";
import { back, intOrNull, str } from "@/lib/actions/helpers";

const GALLERIES = "/admin/galleries";

export async function createGalleryAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isPhotoRole(viewer.role)) back(GALLERIES, "error", "গ্যালারি বানানোর অনুমতি আপনার নেই");

  const title = str(formData, "title");
  const slug = str(formData, "slug").toLowerCase();
  if (!title || title.length > 200) back(GALLERIES, "error", "শিরোনাম দিন (২০০ অক্ষরের মধ্যে)");
  if (!isValidCategorySlug(slug)) {
    back(GALLERIES, "error", "ঠিকানার অংশ শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন হবে");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("galleries")
    .insert({ title, slug, description: str(formData, "description").slice(0, 1000) || null })
    .select("id")
    .single();
  if (error || !data) {
    back(GALLERIES, "error", error?.code === "23505" ? "এই ঠিকানায় আরেকটি গ্যালারি আছে" : "তৈরি করা যায়নি");
  }
  redirect(`${GALLERIES}/${data.id}?ok=${encodeURIComponent("গ্যালারি তৈরি হয়েছে। এখন ছবি যোগ করুন")}`);
}

export async function updateGalleryAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const id = intOrNull(formData, "id");
  const path = `${GALLERIES}/${id}`;
  if (!isPhotoRole(viewer.role) || id === null) back(GALLERIES, "error", "অনুমতি নেই");

  const title = str(formData, "title");
  if (!title || title.length > 200) back(path, "error", "শিরোনাম দিন (২০০ অক্ষরের মধ্যে)");

  const supabase = await createClient();
  const { error } = await supabase
    .from("galleries")
    .update({
      title,
      description: str(formData, "description").slice(0, 1000) || null,
      is_published: formData.get("is_published") === "on",
    })
    .eq("id", id);
  if (error) back(path, "error", "সংরক্ষণ করা যায়নি");
  revalidatePath("/", "layout");
  back(path, "ok", "গ্যালারি সংরক্ষিত হয়েছে");
}

export async function deleteGalleryAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const id = intOrNull(formData, "id");
  if (!isPhotoRole(viewer.role) || id === null) back(GALLERIES, "error", "অনুমতি নেই");

  const supabase = await createClient();
  const { error } = await supabase.from("galleries").delete().eq("id", id);
  if (error) back(GALLERIES, "error", "মোছা যায়নি");
  revalidatePath("/", "layout");
  back(GALLERIES, "ok", "গ্যালারি মুছে ফেলা হয়েছে");
}

// ছবির পিকার থেকে একসঙ্গে একাধিক ছবি যোগ (ক্লায়েন্ট থেকে সরাসরি ডাকা হয়)
export async function addGalleryItemsAction(
  galleryId: number,
  items: { path: string; caption: string | null; credit: string | null }[],
): Promise<{ ok: boolean; error?: string }> {
  const viewer = await requireStaff();
  if (!isPhotoRole(viewer.role)) return { ok: false, error: "অনুমতি নেই" };
  if (!Number.isInteger(galleryId) || items.length === 0 || items.length > 50) {
    return { ok: false, error: "তথ্য ঠিক নয়" };
  }

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("gallery_items")
    .select("sort_order")
    .eq("gallery_id", galleryId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  let order = ((last?.sort_order as number | undefined) ?? 0) + 10;

  const rows = items
    .filter((i) => typeof i.path === "string" && i.path.length > 0 && i.path.length < 300)
    .map((i) => ({
      gallery_id: galleryId,
      path: i.path,
      caption: i.caption?.slice(0, 300) || null,
      credit: i.credit?.slice(0, 120) || null,
      sort_order: (order += 10),
    }));
  if (rows.length === 0) return { ok: false, error: "ছবি পাওয়া যায়নি" };

  const { error } = await supabase.from("gallery_items").insert(rows);
  if (error) return { ok: false, error: "যোগ করা যায়নি" };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateGalleryItemAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const id = intOrNull(formData, "id");
  const galleryId = intOrNull(formData, "gallery_id");
  const path = `${GALLERIES}/${galleryId}`;
  if (!isPhotoRole(viewer.role) || id === null || galleryId === null) back(GALLERIES, "error", "অনুমতি নেই");

  const supabase = await createClient();
  const { error } = await supabase
    .from("gallery_items")
    .update({
      caption: str(formData, "caption").slice(0, 300) || null,
      credit: str(formData, "credit").slice(0, 120) || null,
      sort_order: intOrNull(formData, "sort_order") ?? 0,
    })
    .eq("id", id);
  if (error) back(path, "error", "সংরক্ষণ করা যায়নি");
  revalidatePath("/", "layout");
  back(path, "ok", "ছবির তথ্য সংরক্ষিত হয়েছে");
}

export async function deleteGalleryItemAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  const id = intOrNull(formData, "id");
  const galleryId = intOrNull(formData, "gallery_id");
  const path = `${GALLERIES}/${galleryId}`;
  if (!isPhotoRole(viewer.role) || id === null || galleryId === null) back(GALLERIES, "error", "অনুমতি নেই");

  const supabase = await createClient();
  const { error } = await supabase.from("gallery_items").delete().eq("id", id);
  if (error) back(path, "error", "সরানো যায়নি");
  revalidatePath("/", "layout");
  back(path, "ok", "ছবিটি গ্যালারি থেকে সরানো হয়েছে");
}
