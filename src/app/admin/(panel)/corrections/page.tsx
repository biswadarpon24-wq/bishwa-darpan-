import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isModeratorRole } from "@/lib/roles";
import { formatBnDateTime } from "@/lib/bangla";
import { handleCorrectionAction } from "@/lib/actions/comments";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ভুল রিপোর্ট" };

type Row = {
  id: number;
  article_id: number | null;
  page_url: string | null;
  message: string;
  contact: string | null;
  status: string;
  created_at: string;
};

export default async function CorrectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isModeratorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু মডারেটর, সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("corrections")
    .select("id, article_id, page_url, message, contact, status, created_at")
    .order("status")
    .order("created_at", { ascending: false })
    .limit(60);
  const rows = (data ?? []) as Row[];

  return (
    <div className="space-y-5">
      <h1 className={ui.h1}>পাঠকদের পাঠানো ভুল রিপোর্ট</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <ul className="space-y-3">
        {rows.length === 0 && <li className={ui.muted}>কোনো রিপোর্ট নেই।</li>}
        {rows.map((row) => (
          <li key={row.id} className={`${ui.card} space-y-2`}>
            <p className="text-sm text-muted">
              {row.status === "new" ? "নতুন" : "সমাধান হয়েছে"} · {formatBnDateTime(row.created_at)}
              {row.contact ? ` · যোগাযোগ: ${row.contact}` : ""}
            </p>
            <p className="whitespace-pre-line">{row.message}</p>
            {row.article_id && (
              <p className="text-sm">
                <a className="underline" href={`/admin/articles/${row.article_id}/edit`}>
                  খবরটি খুলুন (#{row.article_id})
                </a>
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {row.status === "new" && (
                <form action={handleCorrectionAction}>
                  <input type="hidden" name="id" value={row.id} />
                  <SubmitButton className={ui.btn}>সমাধান হয়েছে</SubmitButton>
                </form>
              )}
              <form action={handleCorrectionAction}>
                <input type="hidden" name="id" value={row.id} />
                <input type="hidden" name="mode" value="delete" />
                <ConfirmSubmit className={ui.btnDanger} message="রিপোর্টটি মুছে ফেলবেন?">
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
