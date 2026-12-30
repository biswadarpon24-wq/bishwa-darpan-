"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import { back } from "@/lib/actions/helpers";

const BACKUP = "/admin/backup";
const MAX_BYTES = 5.5 * 1024 * 1024;

type Row = Record<string, unknown>;

function pick(row: Row, columns: string[]): Row {
  const out: Row = {};
  for (const key of columns) {
    if (key in row) out[key] = row[key];
  }
  return out;
}

function rowsOf(tables: Record<string, unknown>, name: string): Row[] {
  const value = tables[name];
  return Array.isArray(value) ? (value as Row[]).filter((r) => r && typeof r === "object") : [];
}

const ARTICLE_COLUMNS = [
  "id", "title", "subtitle", "slug", "summary", "body", "category_id", "author_id",
  "feature_image_path", "feature_image_caption", "feature_image_credit", "status",
  "is_breaking", "breaking_until", "scheduled_at", "published_at", "seo_title",
  "seo_description", "created_at",
];

// শুধু সুপার অ্যাডমিন। এক্সপোর্ট করা ফাইল থেকে তথ্য ফেরায়; আগে থেকে থাকা একই আইডির তথ্য ফাইলের তথ্যে বদলে যায়।
export async function importBackupAction(formData: FormData): Promise<void> {
  const viewer = await requireStaff();
  if (viewer.role !== "super_admin") back(BACKUP, "error", "ইমপোর্ট করতে পারেন শুধু সুপার অ্যাডমিন");
  if (!hasAdminClient()) back(BACKUP, "error", "SUPABASE_SECRET_KEY সেট করা নেই");

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) back(BACKUP, "error", "একটি ব্যাকআপ ফাইল বাছুন");
  if (file.size > MAX_BYTES) back(BACKUP, "error", "ফাইল ৫.৫ MB-এর বেশি। এক্সপোর্টের ছোট অংশগুলো আলাদা করে ইমপোর্ট করুন");

  let parsed: { app?: string; format_version?: number; tables?: Record<string, unknown> };
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    back(BACKUP, "error", "ফাইলটি পড়া যায়নি। এটি এই সাইট থেকে এক্সপোর্ট করা JSON ফাইল কিনা দেখুন");
  }
  if (parsed.app !== "bishwa-darpan" || parsed.format_version !== 1 || !parsed.tables) {
    back(BACKUP, "error", "এটি বিশ্বদর্পণের ব্যাকআপ ফাইল নয়, বা সংস্করণ মেলেনি");
  }
  const tables = parsed.tables;

  const admin = createAdminClient();
  const done: string[] = [];

  async function upsert(table: string, rows: Row[], onConflict: string, chunk = 100) {
    for (let i = 0; i < rows.length; i += chunk) {
      const { error } = await admin.from(table).upsert(rows.slice(i, i + chunk), { onConflict });
      if (error) back(BACKUP, "error", `${table} ইমপোর্ট ব্যর্থ: ${error.message}। (আগের অংশগুলো ইতিমধ্যে ফেরানো হয়ে থাকতে পারে)`);
    }
    if (rows.length > 0) done.push(`${table} ${rows.length}`);
  }

  // বিদ্যমান ব্যবহারকারীর তালিকা: যে লেখক এখন আর নেই, তার খবর আপনার নামে বসবে
  const { data: profiles } = await admin.from("profiles").select("id");
  const profileIds = new Set(((profiles ?? []) as { id: string }[]).map((p) => p.id));

  await upsert(
    "categories",
    rowsOf(tables, "categories").map((r) => pick(r, ["id", "name", "slug", "parent_id", "sort_order", "is_active", "created_at"])),
    "id",
    500,
  );
  await upsert(
    "tags",
    rowsOf(tables, "tags").map((r) => pick(r, ["id", "name", "slug", "created_at"])),
    "id",
    500,
  );
  await upsert(
    "static_pages",
    rowsOf(tables, "static_pages").map((r) => pick(r, ["slug", "title", "body", "is_published", "show_in_footer", "sort_order"])),
    "slug",
  );
  await upsert(
    "settings",
    rowsOf(tables, "settings").map((r) => pick(r, ["key", "value"])),
    "key",
  );
  await upsert(
    "media",
    rowsOf(tables, "media").map((r) => {
      const row = pick(r, ["id", "path", "caption", "credit", "alt", "width", "height", "size_bytes", "mime_type", "uploaded_by", "created_at"]);
      if (typeof row.uploaded_by === "string" && !profileIds.has(row.uploaded_by)) row.uploaded_by = null;
      return row;
    }),
    "id",
    200,
  );

  const articles = rowsOf(tables, "articles").map((r) => {
    const row = pick(r, ARTICLE_COLUMNS);
    if (typeof row.author_id !== "string" || !profileIds.has(row.author_id)) row.author_id = viewer.id;
    return row;
  });
  await upsert("articles", articles, "id", 25);

  await upsert(
    "article_tags",
    rowsOf(tables, "article_tags").map((r) => pick(r, ["article_id", "tag_id"])),
    "article_id,tag_id",
    500,
  );

  // হোমপেজ স্লট: যে খবর এখন ডাটাবেসে আছে শুধু সেগুলোই ফেরে
  const slotRows = rowsOf(tables, "homepage_slots");
  if (slotRows.length > 0) {
    const wanted = slotRows.map((r) => r.article_id).filter((v): v is number => typeof v === "number");
    const { data: existing } = wanted.length
      ? await admin.from("articles").select("id").in("id", wanted)
      : { data: [] };
    const existingIds = new Set(((existing ?? []) as { id: number }[]).map((a) => a.id));
    await upsert(
      "homepage_slots",
      slotRows.map((r) => ({
        slot: r.slot,
        article_id: typeof r.article_id === "number" && existingIds.has(r.article_id) ? r.article_id : null,
      })),
      "slot",
    );
  }

  await admin.rpc("reset_identity_sequences");
  revalidatePath("/", "layout");

  back(BACKUP, "ok", done.length ? `ইমপোর্ট সম্পন্ন: ${done.join(", ")}` : "ফাইলে ফেরানোর মতো কিছু পাওয়া যায়নি");
}
