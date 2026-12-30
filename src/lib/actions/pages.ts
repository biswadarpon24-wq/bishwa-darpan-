"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { isEditorRole } from "@/lib/roles";
import { isValidCategorySlug } from "@/lib/slug";
import { isValidDoc } from "@/lib/tiptap";
import { back, intOrNull } from "@/lib/actions/helpers";

export type PageInput = {
  id: number | null;
  slug: string;
  title: string;
  body: unknown;
  is_published: boolean;
  show_in_footer: boolean;
  sort_order: number;
};

export async function savePageAction(
  input: PageInput,
): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) return { ok: false, error: "পেজ বদলানোর অনুমতি আপনার নেই" };

  const title = (input.title ?? "").trim();
  const slug = (input.slug ?? "").trim().toLowerCase();
  if (!title || title.length > 200) return { ok: false, error: "শিরোনাম দিন (২০০ অক্ষরের মধ্যে)" };
  if (!isValidCategorySlug(slug)) {
    return { ok: false, error: "ঠিকানার অংশ শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন হতে পারবে (এবং সাইটের নিজস্ব নাম হতে পারবে না)" };
  }
  if (!isValidDoc(input.body)) return { ok: false, error: "লেখাটি ঠিক নয়। পেজ রিফ্রেশ করে আবার চেষ্টা করুন" };

  const supabase = await createClient();
  const row = {
    slug,
    title,
    body: input.body,
    is_published: Boolean(input.is_published),
    show_in_footer: Boolean(input.show_in_footer),
    sort_order: Number.isFinite(input.sort_order) ? Math.trunc(input.sort_order) : 0,
    updated_at: new Date().toISOString(),
    updated_by: viewer.id,
  };

  let id = input.id;
  if (id === null) {
    const { data, error } = await supabase.from("static_pages").insert(row).select("id").single();
    if (error || !data) {
      return { ok: false, error: error?.code === "23505" ? "এই ঠিকানায় আরেকটি পেজ আছে" : "সংরক্ষণ করা যায়নি" };
    }
    id = data.id as number;
  } else {
    const { slug: _ignored, ...withoutSlug } = row;
    void _ignored;
    const { data, error } = await supabase
      .from("static_pages")
      .update(withoutSlug)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error || !data) return { ok: false, error: "সংরক্ষণ করা যায়নি" };
  }

  revalidatePath("/", "layout");
  return { ok: true, id };
}

export async function deletePageAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) back("/admin/pages", "error", "পেজ মোছার অনুমতি আপনার নেই");

  const id = intOrNull(formData, "id");
  if (id === null) back("/admin/pages", "error", "পেজ পাওয়া যায়নি");

  const supabase = await createClient();
  const { error } = await supabase.from("static_pages").delete().eq("id", id);
  if (error) back("/admin/pages", "error", "মোছা যায়নি");

  revalidatePath("/", "layout");
  back("/admin/pages", "ok", "পেজ মুছে ফেলা হয়েছে");
}
