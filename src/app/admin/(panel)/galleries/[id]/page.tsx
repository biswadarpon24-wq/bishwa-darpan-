import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isPhotoRole } from "@/lib/roles";
import { mediaUrl } from "@/lib/media";
import {
  deleteGalleryAction,
  deleteGalleryItemAction,
  updateGalleryAction,
  updateGalleryItemAction,
} from "@/lib/actions/galleries";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import GalleryItemsAdder from "@/components/admin/GalleryItemsAdder";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "গ্যালারি সম্পাদনা" };

type Item = { id: number; path: string; caption: string | null; credit: string | null; sort_order: number };

export default async function GalleryEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ id: rawId }, sp, viewer] = await Promise.all([params, searchParams, requireStaff()]);
  if (!isPhotoRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু ফটো এডিটর, সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) notFound();

  const supabase = await createClient();
  const [{ data: gallery }, { data: items }] = await Promise.all([
    supabase.from("galleries").select("id, slug, title, description, is_published").eq("id", id).maybeSingle(),
    supabase.from("gallery_items").select("id, path, caption, credit, sort_order").eq("gallery_id", id).order("sort_order").order("id"),
  ]);
  if (!gallery) notFound();
  const rows = (items ?? []) as Item[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className={ui.h1}>গ্যালারি সম্পাদনা</h1>
        <Link href="/admin/galleries" className="text-sm underline">
          সব গ্যালারি
        </Link>
      </div>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={ui.card}>
        <form action={updateGalleryAction} className="space-y-3">
          <input type="hidden" name="id" value={gallery.id} />
          <div>
            <label className={ui.label}>শিরোনাম</label>
            <input name="title" defaultValue={gallery.title} required maxLength={200} className={ui.input} />
          </div>
          <div>
            <label className={ui.label}>বিবরণ</label>
            <textarea name="description" rows={2} maxLength={1000} defaultValue={gallery.description ?? ""} className={ui.input} />
          </div>
          <p className={ui.muted}>ঠিকানা: /gallery/{gallery.slug}</p>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" name="is_published" defaultChecked={gallery.is_published} className="h-5 w-5" />
            প্রকাশিত (পাঠক দেখতে পাবেন)
          </label>
          <SubmitButton className={ui.btn}>সংরক্ষণ</SubmitButton>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className={ui.h2}>ছবি ({rows.length}টি)</h2>
        <GalleryItemsAdder galleryId={gallery.id} />
        <ul className="grid gap-4 sm:grid-cols-2">
          {rows.map((item) => (
            <li key={item.id} className={`${ui.card} space-y-2`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(item.path) ?? ""} alt="" loading="lazy" className="aspect-video w-full rounded-md object-cover" />
              <form action={updateGalleryItemAction} className="space-y-2">
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="gallery_id" value={gallery.id} />
                <input name="caption" defaultValue={item.caption ?? ""} placeholder="ক্যাপশন" maxLength={300} className={ui.input} aria-label="ক্যাপশন" />
                <input name="credit" defaultValue={item.credit ?? ""} placeholder="কৃতিত্ব" maxLength={120} className={ui.input} aria-label="কৃতিত্ব" />
                <div>
                  <label className={ui.label}>ক্রম (ছোট সংখ্যা আগে)</label>
                  <input name="sort_order" type="number" defaultValue={item.sort_order} className={ui.input} />
                </div>
                <SubmitButton className={ui.btnGhost}>সংরক্ষণ</SubmitButton>
              </form>
              <form action={deleteGalleryItemAction}>
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="gallery_id" value={gallery.id} />
                <ConfirmSubmit className={ui.btnDanger} message="ছবিটি গ্যালারি থেকে সরাবেন? (লাইব্রেরিতে থাকবে)">
                  গ্যালারি থেকে সরান
                </ConfirmSubmit>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <form action={deleteGalleryAction}>
        <input type="hidden" name="id" value={gallery.id} />
        <ConfirmSubmit className={ui.btnDanger} message="পুরো গ্যালারি মুছে ফেলবেন?">
          গ্যালারি মুছুন
        </ConfirmSubmit>
      </form>
    </div>
  );
}
