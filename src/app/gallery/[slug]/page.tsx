import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import GalleryViewer from "@/components/site/GalleryViewer";
import { getGallery } from "@/lib/data/engagement";
import { mediaUrl } from "@/lib/media";
import { safeDecode } from "@/lib/urls";

export const revalidate = 120;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = safeDecode((await params).slug);
  const data = await getGallery(slug);
  if (!data) return { title: "গ্যালারি পাওয়া যায়নি", robots: { index: false } };
  const cover = mediaUrl(data.items[0]?.path);
  return {
    title: data.gallery.title,
    description: data.gallery.description ?? undefined,
    alternates: { canonical: `/gallery/${slug}` },
    openGraph: { images: cover ? [{ url: cover }] : undefined },
  };
}

export default async function GalleryPage({ params }: Props) {
  const slug = safeDecode((await params).slug);
  const data = await getGallery(slug);
  if (!data) notFound();

  const items = data.items
    .map((i) => ({ src: mediaUrl(i.path) ?? "", caption: i.caption, credit: i.credit }))
    .filter((i) => i.src);

  return (
    <SiteShell>
      <div className="mx-auto max-w-4xl">
        <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold sm:text-4xl">{data.gallery.title}</h1>
        {data.gallery.description && <p className="mt-2 text-muted">{data.gallery.description}</p>}
        <div className="mt-6">
          <GalleryViewer items={items} />
        </div>
      </div>
    </SiteShell>
  );
}
