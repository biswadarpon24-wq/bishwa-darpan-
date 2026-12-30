import type { Metadata } from "next";
import Link from "next/link";
import EnShell from "@/components/site/EnShell";
import { EN_PAGE_SIZE, getEnglishList } from "@/lib/data/english";
import { mediaUrl } from "@/lib/media";
import { parsePage } from "@/lib/urls";

export const metadata: Metadata = {
  title: "English edition",
  description: "Selected stories in English",
  alternates: { canonical: "/en", languages: { bn: "/" } },
};

export default async function EnglishHomePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const page = parsePage((await searchParams).page);
  const { items, total } = await getEnglishList(page);
  const pages = Math.max(1, Math.ceil(total / EN_PAGE_SIZE));
  const date = (v: string | null) =>
    v ? new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(new Date(v)) : "";

  return (
    <EnShell>
      <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold sm:text-4xl">English edition</h1>
      {items.length === 0 ? (
        <p className="mt-6 text-muted">No English stories have been published yet.</p>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => {
            const img = mediaUrl(a.feature_image_path);
            const href = `/en/${a.article_id}/${encodeURIComponent(a.slug)}`;
            return (
              <li key={a.article_id}>
                <Link href={href} tabIndex={-1} aria-hidden="true">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  ) : (
                    <div className="aspect-video w-full bg-panel" />
                  )}
                </Link>
                <h2 className="mt-2 text-xl font-bold">
                  <Link href={href} className="hover:text-brand">
                    {a.title}
                  </Link>
                </h2>
                {a.summary && <p className="text-muted">{a.summary}</p>}
                <p className="text-sm text-muted">{date(a.published_at)}</p>
              </li>
            );
          })}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-between">
          {page > 1 ? <Link href={`/en?page=${page - 1}`}>← Previous</Link> : <span />}
          <span className="text-sm text-muted">
            {page} / {pages}
          </span>
          {page < pages ? <Link href={`/en?page=${page + 1}`}>Next →</Link> : <span />}
        </nav>
      )}
    </EnShell>
  );
}
