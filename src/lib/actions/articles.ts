"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth";
import { canWriteRole, isEditorRole } from "@/lib/roles";
import { makeSlug } from "@/lib/slug";
import { isValidDoc, plainText } from "@/lib/tiptap";
import { back, intOrNull } from "@/lib/actions/helpers";
import type { ArticleInput, SaveIntent, SaveResult } from "@/lib/article-types";
import type { ArticleStatus } from "@/lib/status";

type Db = Awaited<ReturnType<typeof createClient>>;

const fail = (error: string): SaveResult => ({ ok: false, error });

function dbMessage(code: string | undefined): string {
  if (code === "23514") {
    return "শর্ত পূরণ হয়নি: প্রকাশ বা শিডিউলের জন্য ক্যাটাগরি ও সময় ঠিক আছে কিনা দেখুন";
  }
  if (code === "42501") return "এই কাজের অনুমতি আপনার নেই";
  if (code === "23503") return "বাছাই করা ক্যাটাগরিটি আর নেই";
  return "সংরক্ষণ করা যায়নি";
}

async function ensureTag(supabase: Db, name: string): Promise<number | null> {
  const slug = makeSlug(name);
  if (!slug) return null;

  const { data: byName } = await supabase
    .from("tags")
    .select("id")
    .eq("name", name)
    .maybeSingle();
  if (byName) return byName.id as number;

  const { data: created, error } = await supabase
    .from("tags")
    .insert({ name, slug })
    .select("id")
    .single();
  if (!error && created) return created.id as number;

  // একই স্লাগে আগে থেকেই অন্য ট্যাগ থাকলে সেটিই ব্যবহার হয়
  const { data: bySlug } = await supabase
    .from("tags")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  return bySlug ? (bySlug.id as number) : null;
}

const MESSAGES: Record<SaveIntent, string> = {
  save: "সংরক্ষিত হয়েছে",
  submit_review: "রিভিউয়ের জন্য জমা দেওয়া হয়েছে",
  publish: "খবর প্রকাশিত হয়েছে",
  schedule: "প্রকাশের সময় নির্ধারণ করা হয়েছে",
  unpublish: "খবর প্রত্যাহার করা হয়েছে",
  return_draft: "খসড়ায় ফেরানো হয়েছে",
};

export async function saveArticleAction(
  input: ArticleInput,
  intent: SaveIntent,
): Promise<SaveResult> {
  const viewer = await requireStaff();
  if (!canWriteRole(viewer.role)) return fail("খবর লেখার অনুমতি আপনার নেই");

  // সম্পাদক/অ্যাডমিন সব ক্যাটাগরিতে; সহকারী সম্পাদক শুধু নিজের ক্যাটাগরিতে প্রকাশ-ক্ষমতা পান
  const fullEditor = isEditorRole(viewer.role);
  const scoped = viewer.role === "sub_editor";
  const editor = fullEditor || scoped;
  if (!editor && intent !== "save" && intent !== "submit_review") {
    return fail("এই কাজের অনুমতি আপনার নেই");
  }

  // ---- ইনপুট যাচাই ----
  const title = (input.title ?? "").trim();
  const subtitle = (input.subtitle ?? "").trim();
  const summary = (input.summary ?? "").trim();
  if (!title) return fail("শিরোনাম দিন");
  if (title.length > 300) return fail("শিরোনাম ৩০০ অক্ষরের বেশি হতে পারবে না");
  if (subtitle.length > 400) return fail("উপশিরোনাম ৪০০ অক্ষরের বেশি হতে পারবে না");
  if (summary.length > 600) return fail("সারাংশ ৬০০ অক্ষরের বেশি হতে পারবে না");
  if (!isValidDoc(input.body)) return fail("খবরের লেখাটি ঠিক নয়। পেজ রিফ্রেশ করে আবার চেষ্টা করুন");
  if (JSON.stringify(input.body).length > 1_000_000) {
    return fail("লেখা অনেক বড় হয়ে গেছে। ছবি বা এমবেড কমিয়ে দেখুন");
  }
  const slug = makeSlug(input.slug?.trim() ? input.slug : title) || "khobor";

  const supabase = await createClient();

  let assigned: number[] = [];
  if (scoped) {
    const { data: rows } = await supabase
      .from("editor_categories")
      .select("category_id")
      .eq("user_id", viewer.id);
    assigned = ((rows ?? []) as { category_id: number }[]).map((r) => r.category_id);
  }
  const inScope = (categoryId: number | null) =>
    fullEditor || (scoped && categoryId !== null && assigned.includes(categoryId));

  // ---- বিদ্যমান খবর ----
  let existingStatus: ArticleStatus | null = null;
  let existingCategory: number | null = null;
  if (input.id !== null) {
    const { data, error } = await supabase
      .from("articles")
      .select("id, status, category_id")
      .eq("id", input.id)
      .maybeSingle();
    if (error || !data) {
      return fail("খবরটি পাওয়া যায়নি, অথবা এটি দেখার অনুমতি আপনার নেই");
    }
    existingStatus = data.status as ArticleStatus;
    existingCategory = (data.category_id as number | null) ?? null;
  }

  if (!fullEditor && existingStatus && existingStatus !== "draft" && !inScope(existingCategory)) {
    return fail("রিভিউয়ে থাকা বা প্রকাশিত খবর আপনি বদলাতে পারবেন না");
  }

  if (
    scoped &&
    (intent === "publish" || intent === "schedule" || intent === "unpublish" || intent === "return_draft")
  ) {
    if (!inScope(input.category_id) || (existingCategory !== null && !inScope(existingCategory))) {
      return fail("এই ক্যাটাগরির খবরে এই কাজের অনুমতি আপনার নেই");
    }
  }
  if (scoped && existingStatus && existingStatus !== "draft" && input.category_id !== null && !inScope(input.category_id)) {
    return fail("খবরটি আপনার ক্যাটাগরির বাইরে নেওয়া যাবে না");
  }

  // ---- নতুন অবস্থা ----
  let status: ArticleStatus = existingStatus ?? "draft";
  switch (intent) {
    case "submit_review":
      status = "in_review";
      break;
    case "publish":
      status = "published";
      break;
    case "schedule":
      status = "scheduled";
      break;
    case "unpublish":
      status = "unpublished";
      break;
    case "return_draft":
      status = "draft";
      break;
    default:
      break;
  }

  if (status === "published" || status === "scheduled") {
    if (input.category_id === null) return fail("প্রকাশের আগে ক্যাটাগরি বেছে নিন");
    if (plainText(input.body).trim().length === 0) return fail("খবরের মূল লেখা ফাঁকা");
  }

  let scheduledAt: string | null = null;
  if (status === "scheduled") {
    const t = input.scheduled_at ? new Date(input.scheduled_at).getTime() : NaN;
    if (Number.isNaN(t)) return fail("শিডিউলের সময় দিন");
    if (intent === "schedule" && t < Date.now() + 60_000) {
      return fail("শিডিউলের সময় ভবিষ্যতের হতে হবে");
    }
    scheduledAt = new Date(t).toISOString();
  }

  const isBreaking = editor ? Boolean(input.is_breaking) : false;
  let breakingUntil: string | null = null;
  if (isBreaking) {
    const t = input.breaking_until ? new Date(input.breaking_until).getTime() : NaN;
    breakingUntil = new Date(
      Number.isNaN(t) ? Date.now() + 6 * 3600_000 : t,
    ).toISOString();
  }

  const clean = (value: string | null | undefined) => (value ?? "").trim() || null;

  const row = {
    title,
    subtitle: subtitle || null,
    summary: summary || null,
    slug,
    body: input.body,
    category_id: input.category_id,
    feature_image_path: input.feature_image_path || null,
    feature_image_caption: clean(input.feature_image_caption),
    feature_image_credit: clean(input.feature_image_credit),
    seo_title: clean(input.seo_title),
    seo_description: clean(input.seo_description),
    status,
    is_breaking: isBreaking,
    breaking_until: breakingUntil,
    scheduled_at: scheduledAt,
    is_sponsored: editor ? Boolean(input.is_sponsored) : false,
    sponsor_name: editor ? clean(input.sponsor_name) : null,
  };

  // সহকারী সম্পাদকের জন্য দুই ধাপ: আগে লেখকের নিয়মে নিরাপদ সংরক্ষণ, তারপর অবস্থা বদল।
  // (ডাটাবেসের নিয়ম অনুযায়ী খসড়ার ক্যাটাগরি আগে বসাতে হয়, তারপর প্রকাশ করা যায়)
  const safeRow = {
    ...row,
    status: (existingStatus ?? "draft") as ArticleStatus,
    is_breaking: false,
    breaking_until: null,
    scheduled_at: null,
  };
  const needsSecondStep =
    scoped && (row.status !== safeRow.status || row.is_breaking || row.scheduled_at !== null);

  // ---- সংরক্ষণ ----
  let id = input.id;
  if (id === null) {
    const { data, error } = await supabase
      .from("articles")
      .insert({ ...(fullEditor ? row : { ...safeRow, status: "draft" }), author_id: viewer.id })
      .select("id")
      .single();
    if (error || !data) return fail(dbMessage(error?.code));
    id = data.id as number;
  } else {
    const { data, error } = await supabase
      .from("articles")
      .update(fullEditor || !scoped ? row : safeRow)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) return fail(dbMessage(error.code));
    if (!data) return fail("সংরক্ষণ হয়নি: অনুমতি নেই বা খবরটি বদলে গেছে");
  }

  if (needsSecondStep) {
    const { data, error } = await supabase
      .from("articles")
      .update(row)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error || !data) {
      return fail("লেখা সংরক্ষিত হয়েছে, কিন্তু অবস্থা বদলানো যায়নি। এই ক্যাটাগরিতে আপনার অনুমতি আছে কিনা দেখুন");
    }
  }

  // ---- ট্যাগ ----
  const names = [...new Set((input.tags ?? []).map((t) => t.trim()).filter(Boolean))]
    .map((t) => t.slice(0, 80))
    .slice(0, 15);
  const tagIds: number[] = [];
  for (const name of names) {
    const tagId = await ensureTag(supabase, name);
    if (tagId !== null) tagIds.push(tagId);
  }
  await supabase.from("article_tags").delete().eq("article_id", id);
  if (tagIds.length > 0) {
    await supabase
      .from("article_tags")
      .insert(tagIds.map((tag_id) => ({ article_id: id as number, tag_id })));
  }

  // ---- পাঠকের পেজের ক্যাশ নবায়ন (শুধু যখন প্রকাশিত কিছু বদলায়) ----
  if (existingStatus === "published" || status === "published" || status === "scheduled") {
    revalidatePath("/", "layout");
  }

  return { ok: true, id, status, message: MESSAGES[intent] };
}

export async function deleteArticleAction(formData: FormData): Promise<void> {
  await requireStaff();
  const id = intOrNull(formData, "id");
  if (id === null) back("/admin/articles", "error", "খবর পাওয়া যায়নি");

  const supabase = await createClient();
  const { data } = await supabase.from("articles").delete().eq("id", id).select("id");
  if (!data || data.length === 0) {
    back(
      "/admin/articles",
      "error",
      "মোছা যায়নি। সম্পাদক সব খবর মুছতে পারেন; লেখক শুধু নিজের খসড়া খবর মুছতে পারেন",
    );
  }

  revalidatePath("/", "layout");
  back("/admin/articles", "ok", "খবর মুছে ফেলা হয়েছে");
}

export async function restoreVersionAction(formData: FormData): Promise<void> {
  await requireStaff();
  const versionId = intOrNull(formData, "version_id");
  const articleId = intOrNull(formData, "article_id");
  if (versionId === null || articleId === null) {
    back("/admin/articles", "error", "সংস্করণ পাওয়া যায়নি");
  }
  const editPath = `/admin/articles/${articleId}/edit`;

  const supabase = await createClient();
  const { data: version } = await supabase
    .from("article_versions")
    .select("title, subtitle, summary, body")
    .eq("id", versionId)
    .eq("article_id", articleId)
    .maybeSingle();
  if (!version) back(editPath, "error", "সংস্করণটি পাওয়া যায়নি");

  const { data: updated } = await supabase
    .from("articles")
    .update({
      title: version.title,
      subtitle: version.subtitle,
      summary: version.summary,
      body: version.body,
    })
    .eq("id", articleId)
    .select("id")
    .maybeSingle();
  if (!updated) back(editPath, "error", "ফিরিয়ে আনা যায়নি। অনুমতি নেই বা খবর এখন সম্পাদনার অবস্থায় নেই");

  revalidatePath("/", "layout");
  back(editPath, "ok", "পুরোনো সংস্করণ ফিরিয়ে আনা হয়েছে");
}
