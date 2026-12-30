import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import { getVideo } from "@/lib/data/engagement";
import { parseEmbed } from "@/lib/embed";
import { formatBnDate } from "@/lib/bangla";

export const revalidate = 120;

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const video = /^\d{1,12}$/.test(id) ? await getVideo(Number(id)) : null;
  if (!video) return { title: "ভিডিও পাওয়া যায়নি", robots: { index: false } };
  return {
    title: video.title,
    description: video.description ?? undefined,
    alternates: { canonical: `/video/${video.id}` },
  };
}

export default async function VideoPage({ params }: Props) {
  const { id } = await params;
  const video = /^\d{1,12}$/.test(id) ? await getVideo(Number(id)) : null;
  if (!video) notFound();
  const embed = parseEmbed(video.url);

  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl">
        <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold sm:text-4xl">{video.title}</h1>
        <p className="mt-2 text-sm text-muted">{formatBnDate(video.created_at)}</p>
        <div className="mt-4">
          {embed ? (
            <div className="aspect-video w-full bg-black">
              <iframe
                src={embed.src}
                title={video.title}
                loading="lazy"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <p>
              <a href={video.url} target="_blank" rel="noopener noreferrer" className="text-brand underline">
                ভিডিওটি দেখুন
              </a>
            </p>
          )}
        </div>
        {video.description && <p className="mt-4 whitespace-pre-line">{video.description}</p>}
      </article>
    </SiteShell>
  );
}
