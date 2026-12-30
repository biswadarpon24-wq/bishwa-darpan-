import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import { epaperUrl } from "@/lib/epaper";
import { formatBnDate } from "@/lib/bangla";
import { deleteEpaperAction, toggleEpaperAction } from "@/lib/actions/epaper";
import Flash from "@/components/admin/Flash";
import EpaperUploader from "@/components/admin/EpaperUploader";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ই-পেপার" };

export default async function EpaperAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isEditorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("epapers")
    .select("id, edition_date, title, pdf_path, is_published")
    .order("edition_date", { ascending: false })
    .limit(60);
  const rows = (data ?? []) as { id: number; edition_date: string; title: string; pdf_path: string; is_published: boolean }[];

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>ই-পেপার</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <p className={ui.muted}>
        প্রতিটি PDF Supabase-এর ফ্রি ১ GB স্টোরেজ থেকে জায়গা নেয়, তাই রোজ বড় PDF দিলে সেটি দ্রুত ভরে যাবে। জায়গার হিসাব নিয়মিত দেখুন।
      </p>
      <EpaperUploader />
      <ul className="space-y-3">
        {rows.length === 0 && <li className={ui.muted}>এখনো কোনো সংস্করণ নেই।</li>}
        {rows.map((e) => (
          <li key={e.id} className={`${ui.card} space-y-2`}>
            <p className="font-bold">{e.title}</p>
            <p className={ui.muted}>
              {formatBnDate(new Date(`${e.edition_date}T12:00:00+06:00`))} · {e.is_published ? "প্রকাশিত" : "অপ্রকাশিত"} ·{" "}
              <a href={epaperUrl(e.pdf_path) ?? "#"} target="_blank" rel="noreferrer" className="underline">
                PDF
              </a>
            </p>
            <div className="flex flex-wrap gap-2">
              <form action={toggleEpaperAction}>
                <input type="hidden" name="id" value={e.id} />
                <input type="hidden" name="publish" value={e.is_published ? "0" : "1"} />
                <SubmitButton className={e.is_published ? ui.btnGhost : ui.btn}>
                  {e.is_published ? "প্রকাশ বন্ধ করুন" : "প্রকাশ করুন"}
                </SubmitButton>
              </form>
              <form action={deleteEpaperAction}>
                <input type="hidden" name="id" value={e.id} />
                <ConfirmSubmit className={ui.btnDanger} message="সংস্করণ ও PDF চিরতরে মুছে ফেলবেন?">
                  মুছুন
                </ConfirmSubmit>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
