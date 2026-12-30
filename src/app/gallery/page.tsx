import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/site/SiteShell";
import { getGalleries, getGalleryCovers } from "@/lib/data/engagement";
import { mediaUrl } from "@/lib/media";
import { formatBnDate } from "@/lib/bangla";

export const revalidate = 120;
export const metadata: Metadata = {
  title: "ফটো গ্যালারি",
  description: "ছবিতে সর্বশেষ ঘটনা",
  alternates: { canonical: "/gallery" },
};

export default async function GalleriesPage() {
  const galleries = await getGalleries();
  const covers = await getGalleryCovers(galleries.map((g) => g.id));

  return (
    <SiteShell>
      <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold sm:text-4xl">ফটো গ্যালারি</h1>
      {galleries.length === 0 ? (
        <p className="mt-6 text-muted">এখনো কোনো গ্যালারি প্রকাশিত হয়নি।</p>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {galleries.map((g) => {
            const cover = mediaUrl(covers.get(g.id));
            return (
              <li key={g.id}>
                <Link href={`/gallery/${g.slug}`} className="block">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  ) : (
                    <div className="aspect-video w-full bg-panel" />
                  )}
                  <h2 className="mt-2 text-xl font-bold hover:text-brand">{g.title}</h2>
                </Link>
                <p className="text-sm text-muted">{formatBnDate(g.created_at)}</p>
              </li>
            );
          })}
        </ul>
      )}
    </SiteShell>
  );
}
