import Link from "next/link";
import NewsletterForm from "@/components/site/NewsletterForm";
import PushSubscribe from "@/components/site/PushSubscribe";
import { toBnDigits } from "@/lib/bangla";
import type { SiteSettings } from "@/lib/types";

const socialLabels: [keyof SiteSettings, string][] = [
  ["facebook", "Facebook"],
  ["youtube", "YouTube"],
  ["x", "X"],
  ["instagram", "Instagram"],
  ["tiktok", "TikTok"],
];

export default function SiteFooter({
  settings,
  pages,
}: {
  settings: SiteSettings;
  pages: { slug: string; title: string }[];
}) {
  const socials = socialLabels.filter(([key]) => Boolean(settings[key]));

  return (
    <footer className="no-print mt-10 bg-black text-white">
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8">
        <p className="font-headline text-2xl font-bold">{settings.name}</p>
        {settings.footer_text && <p className="text-sm text-white/80">{settings.footer_text}</p>}

        <NewsletterForm />
        <PushSubscribe />

        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <li>
            <Link href="/archive" className="underline-offset-4 hover:underline">
              আর্কাইভ
            </Link>
          </li>
          <li>
            <Link href="/gallery" className="underline-offset-4 hover:underline">
              ফটো গ্যালারি
            </Link>
          </li>
          <li>
            <Link href="/video" className="underline-offset-4 hover:underline">
              ভিডিও
            </Link>
          </li>
          <li>
            <Link href="/account" className="underline-offset-4 hover:underline">
              আমার অ্যাকাউন্ট
            </Link>
          </li>
          <li>
            <Link href="/epaper" className="underline-offset-4 hover:underline">
              ই-পেপার
            </Link>
          </li>
          <li>
            <Link href="/support" className="underline-offset-4 hover:underline">
              আমাদের সহায়তা করুন
            </Link>
          </li>
          <li>
            <Link href="/en" lang="en" className="underline-offset-4 hover:underline">
              English
            </Link>
          </li>
        </ul>

        {pages.length > 0 && (
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {pages.map((page) => (
              <li key={page.slug}>
                <Link href={`/p/${page.slug}`} className="underline-offset-4 hover:underline">
                  {page.title}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {socials.length > 0 && (
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {socials.map(([key, label]) => (
              <li key={key}>
                <a
                  href={settings[key] as string}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline-offset-4 hover:underline"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        )}

        {settings.contact_email && (
          <p className="text-sm">
            যোগাযোগ:{" "}
            <a href={`mailto:${settings.contact_email}`} className="underline">
              {settings.contact_email}
            </a>
          </p>
        )}

        <p className="text-sm text-white/70">
          © {toBnDigits(new Date().getFullYear())} {settings.name}।{" "}
          <Link href="/rss.xml" className="underline-offset-4 hover:underline">
            RSS
          </Link>
        </p>
      </div>
    </footer>
  );
}
