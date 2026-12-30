import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/site/SiteShell";
import { getEpapers } from "@/lib/data/epaper";
import { mediaUrl } from "@/lib/media";
import { formatBnDate } from "@/lib/bangla";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "ই-পেপার",
  description: "দৈনিক সংস্করণের পিডিএফ",
  alternates: { canonical: "/epaper" },
};

export default async function EpaperListPage() {
  const editions = await getEpapers();
  return (
    <SiteShell>
      <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold sm:text-4xl">ই-পেপার</h1>
      {editions.length === 0 ? (
        <p className="mt-6 text-muted">এখনো কোনো সংস্করণ প্রকাশিত হয়নি।</p>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {editions.map((e) => {
            const cover = mediaUrl(e.cover_path);
            return (
              <li key={e.id}>
                <Link href={`/epaper/${e.edition_date}`} className="block">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" loading="lazy" className="aspect-[3/4] w-full object-cover" />
                  ) : (
                    <div className="flex aspect-[3/4] w-full items-center justify-center bg-panel text-muted">PDF</div>
                  )}
                  <h2 className="mt-2 text-lg font-bold hover:text-brand">{e.title}</h2>
                </Link>
                <p className="text-sm text-muted">{formatBnDate(new Date(`${e.edition_date}T12:00:00+06:00`))}</p>
              </li>
            );
          })}
        </ul>
      )}
    </SiteShell>
  );
}
