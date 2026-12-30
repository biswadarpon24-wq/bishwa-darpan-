"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { canWriteRole, isEditorRole } from "@/lib/roles";
import { isValidCategorySlug, makeSlug } from "@/lib/slug";
import { back, intOrNull, str } from "@/lib/actions/helpers";

const CATEGORIES = "/admin/categories";
const TAGS = "/admin/tags";

function readCategory(formData: FormData) {
  return {
    name: str(formData, "name"),
    slug: str(formData, "slug").toLowerCase(),
    parent_id: intOrNull(formData, "parent_id"),
    sort_order: intOrNull(formData, "sort_order") ?? 0,
    is_active: formData.get("is_active") === "on",
  };
}

function checkCategory(c: ReturnType<typeof readCategory>, selfId?: number) {
  if (c.name.length < 1 || c.name.length > 80) {
    back(CATEGORIES, "error", "ক্যাটাগরির নাম ১ থেকে ৮০ অক্ষরের মধ্যে দিন");
  }
  if (!isValidCategorySlug(c.slug)) {
    back(
      CATEGORIES,
      "error",
      "স্লাগ শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন (যেমন: world-news) হতে পারবে",
    );
  }
  if (selfId !== undefined && c.parent_id === selfId) {
    back(CATEGORIES, "error", "ক্যাটাগরি নিজেই নিজের অভিভাবক হতে পারে না");
  }
}

function categoryError(code: string | undefined): string {
  if (code === "23505") return "এই স্লাগে আরেকটি ক্যাটাগরি আছে";
  if (code === "42501") return "এই কাজের অনুমতি আপনার নেই";
  return "সংরক্ষণ করা যায়নি";
}

export async function createCategoryAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) {
    back(CATEGORIES, "error", "ক্যাটাগরি বদলানোর অনুমতি আপনার নেই");
  }
  const input = readCategory(formData);
  checkCategory(input);

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert(input);
  if (error) back(CATEGORIES, "error", categoryError(error.code));

  revalidatePath("/", "layout");
  back(CATEGORIES, "ok", "ক্যাটাগরি যোগ হয়েছে");
}

export async function updateCategoryAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) {
    back(CATEGORIES, "error", "ক্যাটাগরি বদলানোর অনুমতি আপনার নেই");
  }
  const id = intOrNull(formData, "id");
  if (id === null) back(CATEGORIES, "error", "ক্যাটাগরি পাওয়া যায়নি");

  const input = readCategory(formData);
  checkCategory(input, id);

  const supabase = await createClient();
  const { error } = await supabase.from("categories").update(input).eq("id", id);
  if (error) back(CATEGORIES, "error", categoryError(error.code));

  revalidatePath("/", "layout");
  back(CATEGORIES, "ok", "ক্যাটাগরি হালনাগাদ হয়েছে");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) {
    back(CATEGORIES, "error", "ক্যাটাগরি মোছার অনুমতি আপনার নেই");
  }
  const id = intOrNull(formData, "id");
  if (id === null) back(CATEGORIES, "error", "ক্যাটাগরি পাওয়া যায়নি");

  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") {
      back(
        CATEGORIES,
        "error",
        "এই ক্যাটাগরিতে খবর আছে। আগে খবরগুলো সরান, অথবা ক্যাটাগরিটি নিষ্ক্রিয় করুন",
      );
    }
    back(CATEGORIES, "error", "মোছা যায়নি");
  }

  revalidatePath("/", "layout");
  back(CATEGORIES, "ok", "ক্যাটাগরি মোছা হয়েছে");
}

export async function createTagAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!canWriteRole(viewer.role)) {
    back(TAGS, "error", "ট্যাগ যোগ করার অনুমতি আপনার নেই");
  }
  const name = str(formData, "name");
  if (name.length < 1 || name.length > 80) {
    back(TAGS, "error", "ট্যাগের নাম ১ থেকে ৮০ অক্ষরের মধ্যে দিন");
  }
  const slug = makeSlug(name);
  if (!slug) back(TAGS, "error", "এই নাম থেকে স্লাগ বানানো যায়নি");

  const supabase = await createClient();
  const { error } = await supabase.from("tags").insert({ name, slug });
  if (error) {
    back(
      TAGS,
      "error",
      error.code === "23505" ? "এই ট্যাগ আগেই আছে" : "সংরক্ষণ করা যায়নি",
    );
  }
  back(TAGS, "ok", "ট্যাগ যোগ হয়েছে");
}

export async function updateTagAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) {
    back(TAGS, "error", "ট্যাগ বদলানোর অনুমতি আপনার নেই");
  }
  const id = intOrNull(formData, "id");
  const name = str(formData, "name");
  if (id === null || name.length < 1 || name.length > 80) {
    back(TAGS, "error", "সঠিক নাম দিন");
  }
  const slug = makeSlug(name);
  if (!slug) back(TAGS, "error", "এই নাম থেকে স্লাগ বানানো যায়নি");

  const supabase = await createClient();
  const { error } = await supabase.from("tags").update({ name, slug }).eq("id", id);
  if (error) {
    back(
      TAGS,
      "error",
      error.code === "23505" ? "এই নামের ট্যাগ আগেই আছে" : "সংরক্ষণ করা যায়নি",
    );
  }
  revalidatePath("/", "layout");
  back(TAGS, "ok", "ট্যাগ হালনাগাদ হয়েছে");
}

export async function deleteTagAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (!isEditorRole(viewer.role)) {
    back(TAGS, "error", "ট্যাগ মোছার অনুমতি আপনার নেই");
  }
  const id = intOrNull(formData, "id");
  if (id === null) back(TAGS, "error", "ট্যাগ পাওয়া যায়নি");

  const supabase = await createClient();
  const { error } = await supabase.from("tags").delete().eq("id", id);
  if (error) back(TAGS, "error", "মোছা যায়নি");

  revalidatePath("/", "layout");
  back(TAGS, "ok", "ট্যাগ মোছা হয়েছে");
}
