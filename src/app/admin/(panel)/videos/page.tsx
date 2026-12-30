import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isPhotoRole } from "@/lib/roles";
import { deleteVideoAction, saveVideoAction } from "@/lib/actions/videos";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ভিডিও" };

type Video = { id: number; title: string; url: string; description: string | null; is_published: boolean };

function Fields({ video }: { video?: Video }) {
  return (
    <div className="space-y-3">
      <div>
        <label className={ui.label}>শিরোনাম</label>
        <input name="title" required maxLength={200} defaultValue={video?.title} className={ui.input} />
      </div>
      <div>
        <label className={ui.label}>YouTube বা Facebook ভিডিওর লিংক</label>
        <input name="url" type="url" required maxLength={500} defaultValue={video?.url} className={ui.input} />
      </div>
      <div>
        <label className={ui.label}>বিবরণ (ঐচ্ছিক)</label>
        <textarea name="description" rows={2} maxLength={1000} defaultValue={video?.description ?? ""} className={ui.input} />
      </div>
      <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" name="is_published" defaultChecked={video?.is_published ?? true} className="h-5 w-5" />
        প্রকাশিত
      </label>
    </div>
  );
}

export default async function VideosAdminPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  if (!isPhotoRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু ফটো/ভিডিও এডিটর, সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("videos")
    .select("id, title, url, description, is_published")
    .order("id", { ascending: false })
    .limit(80);
  const rows = (data ?? []) as Video[];

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>ভিডিও</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-3`}>নতুন ভিডিও</h2>
        <form action={saveVideoAction} className="space-y-3">
          <Fields />
          <SubmitButton className={ui.btn}>যোগ করুন</SubmitButton>
        </form>
      </section>

      <ul className="space-y-3">
        {rows.length === 0 && <li className={ui.muted}>এখনো কোনো ভিডিও নেই।</li>}
        {rows.map((video) => (
          <li key={video.id}>
            <details className={ui.card}>
              <summary className="cursor-pointer">
                <span className="font-bold">{video.title}</span>{" "}
                <span className={ui.muted}>{video.is_published ? "· প্রকাশিত" : "· অপ্রকাশিত"}</span>
              </summary>
              <div className="mt-3 space-y-3">
                <form action={saveVideoAction} className="space-y-3">
                  <input type="hidden" name="id" value={video.id} />
                  <Fields video={video} />
                  <SubmitButton className={ui.btn}>সংরক্ষণ</SubmitButton>
                </form>
                <form action={deleteVideoAction}>
                  <input type="hidden" name="id" value={video.id} />
                  <ConfirmSubmit className={ui.btnDanger} message="ভিডিওটি মুছে ফেলবেন?">
                    মুছুন
                  </ConfirmSubmit>
                </form>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
