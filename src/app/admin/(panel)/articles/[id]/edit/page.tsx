import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hasPublishingRole, isEditorRole } from "@/lib/roles";
import { getFormSupport } from "@/lib/data/admin";
import { emptyDoc, isValidDoc } from "@/lib/tiptap";
import type { ArticleInput } from "@/lib/article-types";
import type { ArticleStatus } from "@/lib/status";
import ArticleForm from "@/components/admin/ArticleForm";
import Flash from "@/components/admin/Flash";
import StatusBadge from "@/components/admin/StatusBadge";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "খবর সম্পাদনা" };

export default async function EditArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ id: rawId }, sp, viewer] = await Promise.all([params, searchParams, requireStaff()]);
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) notFound();

  const supabase = await createClient();
  const { data: article } = await supabase
    .from("articles")
    .select("*, article_tags(tags(name))")
    .eq("id", id)
    .maybeSingle();
  if (!article) notFound();

  const status = article.status as ArticleStatus;

  // সহকারী সম্পাদক শুধু নিজের ক্যাটাগরিতে সম্পাদকের মতো কাজ করেন
  let editor = isEditorRole(viewer.role);
  if (!editor && viewer.role === "sub_editor") {
    const { data: assigned } = await supabase
      .from("editor_categories")
      .select("category_id")
      .eq("user_id", viewer.id);
    const ids = ((assigned ?? []) as { category_id: number }[]).map((r) => r.category_id);
    editor = article.category_id !== null && ids.includes(article.category_id as number);
  }
  const canPublish = editor || (hasPublishingRole(viewer.role) && status === "draft");

  // প্রতিবেদক রিভিউয়ে থাকা বা প্রকাশিত খবর বদলাতে পারেন না
  if (!editor && status !== "draft") {
    return (
      <div className="space-y-4">
        <h1 className={ui.h1}>{article.title}</h1>
        <p>
          <StatusBadge status={status} />
        </p>
        <p className={ui.muted}>
          এই খবর এখন সম্পাদনার অবস্থায় নেই। সম্পাদক খসড়ায় ফেরত দিলে আবার বদলাতে পারবেন।
        </p>
        <Link href={`/admin/articles/${id}/preview`} className={ui.btnGhost}>
          প্রিভিউ দেখুন
        </Link>
      </div>
    );
  }

  const tags = ((article.article_tags ?? []) as { tags: { name?: string } | null }[])
    .map((row) => row.tags?.name)
    .filter((name): name is string => Boolean(name));

  const initial: ArticleInput = {
    id,
    title: article.title ?? "",
    subtitle: article.subtitle ?? "",
    summary: article.summary ?? "",
    slug: article.slug ?? "",
    category_id: article.category_id ?? null,
    tags,
    feature_image_path: article.feature_image_path ?? null,
    feature_image_caption: article.feature_image_caption ?? "",
    feature_image_credit: article.feature_image_credit ?? "",
    body: isValidDoc(article.body) ? article.body : emptyDoc,
    seo_title: article.seo_title ?? "",
    seo_description: article.seo_description ?? "",
    is_breaking: Boolean(article.is_breaking),
    breaking_until: article.breaking_until ?? null,
    scheduled_at: article.scheduled_at ?? null,
    is_sponsored: Boolean(article.is_sponsored),
    sponsor_name: article.sponsor_name ?? "",
  };

  const { categories, tagSuggestions } = await getFormSupport();

  return (
    <div className="space-y-4">
      <h1 className={ui.h1}>খবর সম্পাদনা</h1>
      <Flash ok={sp.ok} error={sp.error} />
      {editor && (
        <p className="text-sm">
          <a href={`/admin/articles/${id}/live`} className="underline">
            লাইভ ব্লগ পরিচালনা
          </a>
          {" · "}
          <a href={`/admin/articles/${id}/translate`} className="underline">
            ইংরেজি অনুবাদ
          </a>
        </p>
      )}
      <ArticleForm
        initial={initial}
        initialStatus={status}
        isEditor={canPublish}
        categories={categories}
        tagSuggestions={tagSuggestions}
      />
    </div>
  );
}
