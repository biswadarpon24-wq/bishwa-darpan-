import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import { getEpaper } from "@/lib/data/epaper";
import { epaperUrl } from "@/lib/epaper";
import { formatBnDate } from "@/lib/bangla";

export const revalidate = 300;

type Props = { params: Promise<{ date: string }> };
const valid = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;
  const e = valid(date) ? await getEpaper(date) : null;
  if (!e) return { title: "ই-পেপার পাওয়া যায়নি", robots: { index: false } };
  return { title: e.title, alternates: { canonical: `/epaper/${date}` } };
}

export default async function EpaperPage({ params }: Props) {
  const { date } = await params;
  const e = valid(date) ? await getEpaper(date) : null;
  if (!e) notFound();
  const pdf = epaperUrl(e.pdf_path) ?? "";

  return (
    <SiteShell>
      <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold">{e.title}</h1>
      <p className="mt-1 text-muted">{formatBnDate(new Date(`${e.edition_date}T12:00:00+06:00`))}</p>
      <p className="mt-4">
        <a
          href={pdf}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center rounded-md bg-brand px-6 font-bold text-on-brand hover:bg-brand-dark"
        >
          PDF খুলুন / ডাউনলোড করুন
        </a>
      </p>
      <p className="mt-2 text-sm text-muted">ফোনের কিছু ব্রাউজারে নিচের দর্শক কাজ করে না; তখন ওপরের বোতাম ব্যবহার করুন।</p>
      <div className="mt-4 hidden h-[80dvh] w-full md:block">
        <iframe src={pdf} title={e.title} className="h-full w-full rounded-md border border-rule" />
      </div>
    </SiteShell>
  );
}
