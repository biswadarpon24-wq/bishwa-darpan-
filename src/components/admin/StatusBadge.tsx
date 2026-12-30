import { statusLabels, type ArticleStatus } from "@/lib/status";

const tone: Record<ArticleStatus, string> = {
  draft: "bg-panel text-ink",
  in_review: "bg-amber-100 text-amber-900",
  scheduled: "bg-sky-100 text-sky-900",
  published: "bg-green-100 text-green-900",
  unpublished: "bg-brand/15 text-brand-dark",
};

export default function StatusBadge({ status }: { status: ArticleStatus }) {
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-bold ${tone[status]}`}>
      {statusLabels[status]}
    </span>
  );
}
