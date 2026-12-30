import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isPhotoRole } from "@/lib/roles";
import { createGalleryAction } from "@/lib/actions/galleries";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ফটো গ্যালারি" };

export default async function GalleriesAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isPhotoRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু ফটো এডিটর, সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("galleries")
    .select("id, slug, title, is_published")
    .order("id", { ascending: false })
    .limit(60);
  const rows = (data ?? []) as { id: number; slug: string; title: string; is_published: boolean }[];

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>ফটো গ্যালারি</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-3`}>নতুন গ্যালারি</h2>
        <form action={createGalleryAction} className="space-y-3">
          <div>
            <label className={ui.label}>শিরোনাম</label>
            <input name="title" required maxLength={200} className={ui.input} />
          </div>
          <div>
            <label className={ui.label}>ঠিকানার অংশ (ইংরেজিতে, যেমন: eid-2026)</label>
            <input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" className={ui.input} />
          </div>
          <div>
            <label className={ui.label}>বিবরণ (ঐচ্ছিক)</label>
            <textarea name="description" rows={2} maxLength={1000} className={ui.input} />
          </div>
          <SubmitButton className={ui.btn}>তৈরি করুন</SubmitButton>
        </form>
      </section>

      <ul className="space-y-3">
        {rows.length === 0 && <li className={ui.muted}>এখনো কোনো গ্যালারি নেই।</li>}
        {rows.map((g) => (
          <li key={g.id} className={`${ui.card} flex flex-wrap items-center justify-between gap-3`}>
            <div>
              <Link href={`/admin/galleries/${g.id}`} className="font-bold hover:underline">
                {g.title}
              </Link>
              <p className={ui.muted}>
                /gallery/{g.slug} · {g.is_published ? "প্রকাশিত" : "অপ্রকাশিত"}
              </p>
            </div>
            <Link href={`/admin/galleries/${g.id}`} className={ui.btnGhost}>
              সম্পাদনা
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
