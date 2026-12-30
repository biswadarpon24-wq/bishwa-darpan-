"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { hasPublishingRole } from "@/lib/roles";
import { makeSlug } from "@/lib/slug";
import { isValidDoc } from "@/lib/tiptap";

export type TranslationInput = {
  articleId: number;
  title: string;
  summary: string;
  slug: string;
  body: unknown;
  isPublished: boolean;
};

export async function saveTranslationAction(
  input: TranslationInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const viewer = await requireStaff();
  if (!hasPublishingRole(viewer.role)) return { ok: false, error: "অনুবাদ পরিচালনার অনুমতি আপনার নেই" };
  if (!Number.isInteger(input.articleId) || input.articleId <= 0) return { ok: false, error: "খবর পাওয়া যায়নি" };

  const title = (input.title ?? "").trim();
  const summary = (input.summary ?? "").trim();
  if (!title || title.length > 300) return { ok: false, error: "ইংরেজি শিরোনাম দিন (৩০০ অক্ষরের মধ্যে)" };
  if (summary.length > 600) return { ok: false, error: "সারাংশ ৬০০ অক্ষরের বেশি হতে পারবে না" };
  if (!isValidDoc(input.body)) return { ok: false, error: "লেখাটি ঠিক নয়। পেজ রিফ্রেশ করে আবার চেষ্টা করুন" };
  const slug = makeSlug(input.slug?.trim() ? input.slug : title) || "story";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("article_translations")
    .upsert(
      {
        article_id: input.articleId,
        lang: "en",
        title,
        summary: summary || null,
        body: input.body,
        slug,
        is_published: Boolean(input.isPublished),
        updated_by: viewer.id,
      },
      { onConflict: "article_id,lang" },
    )
    .select("article_id")
    .maybeSingle();
  if (error || !data) return { ok: false, error: "সংরক্ষণ হয়নি। এই খবরে অনুবাদের অনুমতি আপনার আছে কিনা দেখুন" };

  revalidatePath("/", "layout");
  return { ok: true };
}
