import { requireStaff } from "@/lib/auth";
import { canWriteRole, hasPublishingRole } from "@/lib/roles";
import { getFormSupport } from "@/lib/data/admin";
import { emptyDoc } from "@/lib/tiptap";
import type { ArticleInput } from "@/lib/article-types";
import ArticleForm from "@/components/admin/ArticleForm";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "নতুন খবর" };

const blank: ArticleInput = {
  id: null,
  title: "",
  subtitle: "",
  summary: "",
  slug: "",
  category_id: null,
  tags: [],
  feature_image_path: null,
  feature_image_caption: "",
  feature_image_credit: "",
  body: emptyDoc,
  seo_title: "",
  seo_description: "",
  is_breaking: false,
  breaking_until: null,
  scheduled_at: null,
  is_sponsored: false,
  sponsor_name: "",
};

export default async function NewArticlePage() {
  const viewer = await requireStaff();
  if (!canWriteRole(viewer.role)) {
    return <p className={ui.muted}>খবর লেখার অনুমতি আপনার নেই।</p>;
  }
  const { categories, tagSuggestions } = await getFormSupport();

  return (
    <div className="space-y-4">
      <h1 className={ui.h1}>নতুন খবর</h1>
      <ArticleForm
        initial={blank}
        initialStatus={null}
        isEditor={hasPublishingRole(viewer.role)}
        categories={categories}
        tagSuggestions={tagSuggestions}
      />
    </div>
  );
}
