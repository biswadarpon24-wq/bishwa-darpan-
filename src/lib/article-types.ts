import type { ArticleStatus } from "@/lib/status";

// ফর্ম থেকে সার্ভারে যাওয়া খবরের তথ্য
export type ArticleInput = {
  id: number | null;
  title: string;
  subtitle: string;
  summary: string;
  slug: string;
  category_id: number | null;
  tags: string[];
  feature_image_path: string | null;
  feature_image_caption: string;
  feature_image_credit: string;
  body: unknown;
  seo_title: string;
  seo_description: string;
  is_breaking: boolean;
  breaking_until: string | null;
  scheduled_at: string | null;
  is_sponsored: boolean;
  sponsor_name: string;
};

// কোন বোতাম চাপা হয়েছে
export type SaveIntent =
  | "save"
  | "submit_review"
  | "publish"
  | "schedule"
  | "unpublish"
  | "return_draft";

export type SaveResult =
  | { ok: true; id: number; status: ArticleStatus; message: string }
  | { ok: false; error: string };
