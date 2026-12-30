import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { mediaUrl } from "@/lib/media";
import type { ArticleStatus } from "@/lib/status";
import RichText from "@/components/article/RichText";
import StatusBadge from "@/components/admin/StatusBadge";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "প্রিভিউ" };

export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id: rawId }] = await Promise.all([params, requireStaff()]);
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) notFound();

  const supabase = await createClient();
  const { data: article } = await supabase
    .from("articles")
    .select("title, subtitle, summary, body, status, feature_image_path, feature_image_caption, feature_image_credit")
    .eq("id", id)
    .maybeSingle();
  if (!article) notFound();

  const image = mediaUrl(article.feature_image_path);

  return (
    <article className="mx-auto max-w-3xl space-y-4 rounded-lg border border-rule bg-paper p-4 sm:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={article.status as ArticleStatus} />
        <span className={ui.muted}>এটি শুধু প্রিভিউ; পাঠক এখনো এটি নাও দেখতে পারেন</span>
        <Link href={`/admin/articles/${id}/edit`} className="text-sm underline">
          সম্পাদনায় ফিরুন
        </Link>
      </div>
      <h1 className="text-3xl font-bold sm:text-4xl">{article.title}</h1>
      {article.subtitle && <p className="text-xl text-muted">{article.subtitle}</p>}
      {image && (
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt={article.title} className="w-full rounded-md" />
          {(article.feature_image_caption || article.feature_image_credit) && (
            <figcaption className="mt-1 text-sm text-muted">
              {[article.feature_image_caption, article.feature_image_credit].filter(Boolean).join(" | ")}
            </figcaption>
          )}
        </figure>
      )}
      <RichText doc={article.body} />
    </article>
  );
}
