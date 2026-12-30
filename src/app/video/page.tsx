import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/site/SiteShell";
import { getVideos } from "@/lib/data/engagement";
import { parseEmbed } from "@/lib/embed";
import { formatBnDate } from "@/lib/bangla";

export const revalidate = 120;
export const metadata: Metadata = {
  title: "ভিডিও",
  description: "সর্বশেষ ভিডিও",
  alternates: { canonical: "/video" },
};

// YouTube ভিডিওর থাম্বনেইল ঠিকানা (Facebook ভিডিওর থাম্বনেইল নেই, তাই ফাঁকা ঘর)
function thumbnail(url: string): string | null {
  const info = parseEmbed(url);
  if (info?.provider !== "youtube") return null;
  const id = info.src.split("/embed/")[1];
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export default async function VideosPage() {
  const videos = await getVideos();

  return (
    <SiteShell>
      <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold sm:text-4xl">ভিডিও</h1>
      {videos.length === 0 ? (
        <p className="mt-6 text-muted">এখনো কোনো ভিডিও প্রকাশিত হয়নি।</p>
      ) : (
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {videos.map((v) => {
            const thumb = thumbnail(v.url);
            return (
              <li key={v.id}>
                <Link href={`/video/${v.id}`} className="block">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  ) : (
                    <div className="flex aspect-video w-full items-center justify-center bg-panel text-muted">ভিডিও</div>
                  )}
                  <h2 className="mt-2 text-xl font-bold hover:text-brand">{v.title}</h2>
                </Link>
                <p className="text-sm text-muted">{formatBnDate(v.created_at)}</p>
              </li>
            );
          })}
        </ul>
      )}
    </SiteShell>
  );
}
