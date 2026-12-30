import { getArticle, getAuthor } from "@/lib/data/articles";
import { getCategories } from "@/lib/data/site";
import { plainText } from "@/lib/tiptap";
import { apiJson, apiOptions, cardJson } from "@/lib/api-v1";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,12}$/.test(id)) return apiJson({ error: "খবর পাওয়া যায়নি" }, 404);
  const article = await getArticle(Number(id));
  if (!article) return apiJson({ error: "খবর পাওয়া যায়নি" }, 404);

  const [categories, author] = await Promise.all([getCategories(), getAuthor(article.author_id)]);
  return apiJson({
    ...cardJson(article, categories),
    author: author?.full_name ?? null,
    tags: article.tags.map((t) => ({ name: t.name, slug: t.slug })),
    updated_at: article.updated_at,
    is_live: article.is_live,
    // এডিটরের কাঠামোবদ্ধ লেখা (TipTap JSON) ও সাধারণ লেখা। অ্যাপে যেটি সুবিধা সেটি ব্যবহার করুন।
    body: article.body,
    text: plainText(article.body),
  });
}

export function OPTIONS() {
  return apiOptions();
}
