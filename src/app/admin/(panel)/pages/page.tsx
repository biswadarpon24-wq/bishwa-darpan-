import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import Flash from "@/components/admin/Flash";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "পেজ" };

type Row = {
  id: number;
  slug: string;
  title: string;
  is_published: boolean;
  show_in_footer: boolean;
};

export default async function PagesAdminPage({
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
    .from("static_pages")
    .select("id, slug, title, is_published, show_in_footer")
    .order("sort_order")
    .order("id");
  const rows = (data ?? []) as Row[];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={ui.h1}>পেজ</h1>
        <Link href="/admin/pages/new" className={ui.btn}>
          নতুন পেজ
        </Link>
      </div>
      <p className={ui.muted}>
        আমাদের সম্পর্কে, যোগাযোগ, গোপনীয়তা নীতি ইত্যাদি এখানে লিখে &quot;প্রকাশিত&quot; করুন। প্রকাশ না করা পর্যন্ত পাঠক এগুলো দেখবেন না।
      </p>
      <Flash ok={sp.ok} error={sp.error} />

      <ul className="space-y-3">
        {rows.map((row) => (
          <li key={row.id} className={`${ui.card} flex flex-wrap items-center justify-between gap-3`}>
            <div>
              <Link href={`/admin/pages/${row.id}`} className="font-bold hover:underline">
                {row.title}
              </Link>
              <p className={ui.muted}>
                /p/{row.slug} · {row.is_published ? "প্রকাশিত" : "অপ্রকাশিত"}
                {row.show_in_footer ? " · ফুটারে আছে" : ""}
              </p>
            </div>
            <Link href={`/admin/pages/${row.id}`} className={ui.btnGhost}>
              সম্পাদনা
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
