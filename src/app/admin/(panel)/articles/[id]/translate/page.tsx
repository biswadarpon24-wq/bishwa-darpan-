import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { hasPublishingRole } from "@/lib/roles";
import { emptyDoc, isValidDoc } from "@/lib/tiptap";
import RichText from "@/components/article/RichText";
import TranslationForm from "@/components/admin/TranslationForm";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ইংরেজি অনুবাদ" };

export default async function TranslatePage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id: rawId }, viewer] = await Promise.all([params, requireStaff()]);
  if (!hasPublishingRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) notFound();

  const supabase = await createClient();
  const [{ data: article }, { data: tr }] = await Promise.all([
    supabase.from("articles").select("id, title, summary, body").eq("id", id).maybeSingle(),
    supabase.from("article_translations").select("title, summary, slug, body, is_published").eq("article_id", id).eq("lang", "en").maybeSingle(),
  ]);
  if (!article) notFound();

  return (
    <div className="space-y-5">
      <div>
        <h1 className={ui.h1}>ইংরেজি অনুবাদ</h1>
        <Link href={`/admin/articles/${id}/edit`} className="text-sm underline">
          খবর সম্পাদনায় ফিরুন
        </Link>
      </div>
      <p className={ui.muted}>
        অনুবাদ একজন দক্ষ মানুষকে দিয়ে যাচাই করিয়ে প্রকাশ করুন। &quot;AI সহায়তা&quot; পেজ থেকে অনুবাদের খসড়া পাওয়া যায়, তবে তা সরাসরি প্রকাশ করা উচিত নয়।
      </p>

      <details className={ui.card}>
        <summary className="cursor-pointer font-bold">মূল বাংলা খবর দেখুন</summary>
        <div className="mt-3 space-y-2">
          <p className="text-xl font-bold">{article.title}</p>
          {article.summary && <p className="text-muted">{article.summary}</p>}
          <RichText doc={article.body} />
        </div>
      </details>

      <TranslationForm
        articleId={id}
        initial={{
          title: tr?.title ?? "",
          summary: tr?.summary ?? "",
          slug: tr?.slug ?? "",
          body: tr && isValidDoc(tr.body) ? tr.body : emptyDoc,
          isPublished: Boolean(tr?.is_published),
        }}
      />
    </div>
  );
}
