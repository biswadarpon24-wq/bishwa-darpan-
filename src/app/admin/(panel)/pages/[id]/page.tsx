import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import { emptyDoc, isValidDoc } from "@/lib/tiptap";
import PageForm from "@/components/admin/PageForm";
import Flash from "@/components/admin/Flash";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "পেজ সম্পাদনা" };

export default async function EditPagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [{ id: rawId }, sp, viewer] = await Promise.all([params, searchParams, requireStaff()]);
  if (!isEditorRole(viewer.role)) {
    return <p className={ui.muted}>এই পেজ শুধু সম্পাদক ও অ্যাডমিনদের জন্য।</p>;
  }

  if (rawId === "new") {
    return (
      <div className="space-y-4">
        <h1 className={ui.h1}>নতুন পেজ</h1>
        <PageForm
          canDelete={false}
          initial={{ id: null, slug: "", title: "", body: emptyDoc, is_published: false, show_in_footer: true, sort_order: 100 }}
        />
      </div>
    );
  }

  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) notFound();

  const supabase = await createClient();
  const { data: page } = await supabase.from("static_pages").select("*").eq("id", id).maybeSingle();
  if (!page) notFound();

  return (
    <div className="space-y-4">
      <h1 className={ui.h1}>পেজ সম্পাদনা</h1>
      <Flash ok={sp.ok} error={sp.error} />
      <PageForm
        canDelete
        initial={{
          id,
          slug: page.slug,
          title: page.title,
          body: isValidDoc(page.body) ? page.body : emptyDoc,
          is_published: Boolean(page.is_published),
          show_in_footer: Boolean(page.show_in_footer),
          sort_order: Number(page.sort_order ?? 0),
        }}
      />
    </div>
  );
}
