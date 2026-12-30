export const articleStatuses = [
  "draft",
  "in_review",
  "scheduled",
  "published",
  "unpublished",
] as const;

export type ArticleStatus = (typeof articleStatuses)[number];

export const statusLabels: Record<ArticleStatus, string> = {
  draft: "খসড়া",
  in_review: "রিভিউয়ের অপেক্ষায়",
  scheduled: "শিডিউল করা",
  published: "প্রকাশিত",
  unpublished: "প্রত্যাহার করা",
};
