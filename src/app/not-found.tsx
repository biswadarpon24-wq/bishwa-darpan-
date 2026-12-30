import Link from "next/link";
import SiteShell from "@/components/site/SiteShell";

export const metadata = { title: "পেজ পাওয়া যায়নি", robots: { index: false } };

export default function NotFound() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-xl py-12 text-center">
        <h1 className="text-4xl font-bold">পেজটি পাওয়া যায়নি</h1>
        <p className="mt-3 text-muted">
          লিংকটি ভুল হতে পারে, অথবা খবরটি সরিয়ে নেওয়া হয়েছে।
        </p>
        <form action="/search" method="get" role="search" className="mx-auto mt-6 flex max-w-sm">
          <input
            type="search"
            name="q"
            aria-label="খবর খুঁজুন"
            placeholder="খবর খুঁজুন"
            className="min-h-12 w-full rounded-l-md border border-rule bg-paper px-3 text-base"
          />
          <button
            type="submit"
            className="min-h-12 rounded-r-md bg-brand px-5 font-bold text-on-brand hover:bg-brand-dark"
          >
            খুঁজুন
          </button>
        </form>
        <p className="mt-6">
          <Link href="/" className="font-medium text-brand underline">
            প্রথম পাতায় ফিরুন
          </Link>
        </p>
      </div>
    </SiteShell>
  );
}
