import Link from "next/link";
import { toBnNumber } from "@/lib/bangla";

export default function Pagination({
  page,
  totalPages,
  href,
}: {
  page: number;
  totalPages: number;
  href: (page: number) => string;
}) {
  if (totalPages <= 1) return null;
  const btn =
    "inline-flex min-h-11 items-center rounded-md border border-rule bg-paper px-4 font-medium hover:bg-panel";
  return (
    <nav aria-label="পাতা" className="no-print mt-8 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} className={btn} rel="prev">
          ← আগের পাতা
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted">
        {toBnNumber(page)} / {toBnNumber(totalPages)}
      </span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className={btn} rel="next">
          পরের পাতা →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
