import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import { formatBnDate } from "@/lib/bangla";

export const metadata: Metadata = {
  title: "আর্কাইভ",
  description: "তারিখ বেছে পুরোনো খবর দেখুন",
};

type Props = { searchParams: Promise<{ d?: string }> };

function dhakaDate(offsetDays: number): string {
  const date = new Date(Date.now() - offsetDays * 24 * 3600_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(date);
}

export default async function ArchivePage({ searchParams }: Props) {
  const sp = await searchParams;
  if (sp.d && /^\d{4}-\d{2}-\d{2}$/.test(sp.d)) redirect(`/archive/${sp.d}`);

  const recent = Array.from({ length: 14 }, (_, i) => dhakaDate(i));

  return (
    <SiteShell>
      <div className="mx-auto max-w-xl">
        <h1 className="border-t-[3px] border-brand pt-3 text-3xl font-bold">আর্কাইভ</h1>
        <form method="get" className="mt-4 flex gap-2">
          <label htmlFor="d" className="sr-only">
            তারিখ
          </label>
          <input
            id="d"
            name="d"
            type="date"
            required
            max={dhakaDate(0)}
            className="min-h-12 flex-1 rounded-md border border-rule bg-paper px-3 text-base"
          />
          <button
            type="submit"
            className="min-h-12 rounded-md bg-brand px-5 font-bold text-on-brand hover:bg-brand-dark"
          >
            দেখুন
          </button>
        </form>
        <h2 className="mt-8 text-xl font-bold">সাম্প্রতিক দিন</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {recent.map((date) => (
            <li key={date}>
              <Link
                href={`/archive/${date}`}
                className="block rounded-md border border-rule px-4 py-3 hover:bg-panel"
              >
                {formatBnDate(new Date(`${date}T12:00:00+06:00`))}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </SiteShell>
  );
}
