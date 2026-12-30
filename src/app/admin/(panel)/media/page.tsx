import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import { mediaUrl } from "@/lib/media";
import { formatBnDateTime, toBnNumber } from "@/lib/bangla";
import { deleteMediaAction, updateMediaAction } from "@/lib/actions/media";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import MediaUploader from "@/components/admin/MediaUploader";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ছবির লাইব্রেরি" };

const PAGE_SIZE = 24;

type Row = {
  id: number;
  path: string;
  caption: string | null;
  credit: string | null;
  alt: string | null;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  created_at: string;
};

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; page?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;

  const supabase = await createClient();
  const { data, count } = await supabase
    .from("media")
    .select("id, path, caption, credit, alt, width, height, size_bytes, created_at", { count: "exact" })
    .order("id", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  const rows = (data ?? []) as Row[];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const canDelete = isEditorRole(viewer.role);

  return (
    <div className="space-y-5">
      <h1 className={ui.h1}>ছবির লাইব্রেরি</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <MediaUploader />

      <p className={ui.muted}>মোট {toBnNumber(count ?? 0)}টি ছবি</p>

      <ul className="grid gap-4 sm:grid-cols-2">
        {rows.length === 0 && <li className={ui.muted}>এখনো কোনো ছবি নেই।</li>}
        {rows.map((item) => (
          <li key={item.id} className={`${ui.card} space-y-3`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={mediaUrl(item.path) ?? ""}
              alt={item.alt || item.caption || "ছবি"}
              loading="lazy"
              className="aspect-video w-full rounded-md object-cover"
            />
            <p className={ui.muted}>
              {item.width && item.height ? `${toBnNumber(item.width)}×${toBnNumber(item.height)} · ` : ""}
              {item.size_bytes ? `${toBnNumber(Math.round(item.size_bytes / 1024))} KB · ` : ""}
              {formatBnDateTime(item.created_at)}
            </p>
            <form action={updateMediaAction} className="space-y-2">
              <input type="hidden" name="id" value={item.id} />
              <div>
                <label className={ui.label}>ক্যাপশন</label>
                <input name="caption" defaultValue={item.caption ?? ""} maxLength={300} className={ui.input} />
              </div>
              <div>
                <label className={ui.label}>কৃতিত্ব</label>
                <input name="credit" defaultValue={item.credit ?? ""} maxLength={120} className={ui.input} />
              </div>
              <div>
                <label className={ui.label}>ছবির বর্ণনা (দৃষ্টিহীন পাঠকের জন্য)</label>
                <input name="alt" defaultValue={item.alt ?? ""} maxLength={300} className={ui.input} />
              </div>
              <SubmitButton className={ui.btnGhost}>সংরক্ষণ</SubmitButton>
            </form>
            {canDelete && (
              <form action={deleteMediaAction}>
                <input type="hidden" name="id" value={item.id} />
                <ConfirmSubmit className={ui.btnDanger} message="ছবিটি চিরতরে মুছে ফেলবেন? যেসব খবরে আছে সেখানে আর দেখা যাবে না।">
                  ছবি মুছুন
                </ConfirmSubmit>
              </form>
            )}
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <nav aria-label="পাতা" className="flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={`/admin/media?page=${page - 1}`} className={ui.btnGhost}>
              ← আগের পাতা
            </Link>
          ) : (
            <span />
          )}
          <span className={ui.muted}>
            {toBnNumber(page)} / {toBnNumber(totalPages)}
          </span>
          {page < totalPages ? (
            <Link href={`/admin/media?page=${page + 1}`} className={ui.btnGhost}>
              পরের পাতা →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
