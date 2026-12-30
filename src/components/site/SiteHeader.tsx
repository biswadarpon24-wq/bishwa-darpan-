import Link from "next/link";
import Logo from "@/components/layout/Logo";
import TodayDate from "@/components/layout/TodayDate";
import ThemeToggle from "@/components/site/ThemeToggle";
import { mediaUrl } from "@/lib/media";
import type { SiteSettings } from "@/lib/types";
import type { Category } from "@/lib/data/site";

export default function SiteHeader({
  settings,
  categories,
}: {
  settings: SiteSettings;
  categories: Category[];
}) {
  const topLevel = categories.filter((c) => c.parent_id === null);

  return (
    <header className="no-print">
      <div className="bg-black text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2 text-sm">
          <TodayDate />
          <span className="hidden sm:inline">{settings.tagline}</span>
        </div>
      </div>

      <div className="border-b-4 border-brand bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:py-5">
          <Logo logoUrl={mediaUrl(settings.logo_path)} name={settings.name} />
          <div className="flex items-center gap-2">
            <form action="/search" method="get" role="search" className="flex">
              <input
                type="search"
                name="q"
                aria-label="খবর খুঁজুন"
                placeholder="খবর খুঁজুন"
                maxLength={100}
                className="min-h-11 w-32 rounded-l-md border border-rule bg-paper px-3 text-base sm:w-56"
              />
              <button
                type="submit"
                className="min-h-11 rounded-r-md bg-brand px-3 text-base font-bold text-on-brand hover:bg-brand-dark"
              >
                খুঁজুন
              </button>
            </form>
            <ThemeToggle />
          </div>
        </div>
      </div>

      <nav aria-label="প্রধান মেনু" className="border-b border-rule bg-paper">
        <ul className="mx-auto flex max-w-6xl overflow-x-auto px-2">
          <li className="shrink-0">
            <Link href="/" className="block whitespace-nowrap px-3 py-3 font-medium hover:text-brand">
              প্রথম পাতা
            </Link>
          </li>
          {topLevel.map((category) => (
            <li key={category.id} className="shrink-0">
              <Link
                href={`/${category.slug}`}
                className="block whitespace-nowrap px-3 py-3 font-medium hover:text-brand"
              >
                {category.name}
              </Link>
            </li>
          ))}
          <li className="shrink-0">
            <Link href="/gallery" className="block whitespace-nowrap px-3 py-3 font-medium hover:text-brand">
              ছবি
            </Link>
          </li>
          <li className="shrink-0">
            <Link href="/video" className="block whitespace-nowrap px-3 py-3 font-medium hover:text-brand">
              ভিডিও
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
