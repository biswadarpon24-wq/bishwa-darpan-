import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { canWriteRole, isEditorRole } from "@/lib/roles";
import {
  createTagAction,
  deleteTagAction,
  updateTagAction,
} from "@/lib/actions/taxonomy";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ট্যাগ" };

type Tag = { id: number; name: string; slug: string };

export default async function TagsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  const canCreate = canWriteRole(viewer.role);
  const canEdit = isEditorRole(viewer.role);

  const supabase = await createClient();
  const { data } = await supabase
    .from("tags")
    .select("id, name, slug")
    .order("name")
    .limit(500);
  const tags = (data ?? []) as Tag[];

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>ট্যাগ</h1>
      <Flash ok={sp.ok} error={sp.error} />

      {canCreate && (
        <section className={ui.card}>
          <h2 className={`${ui.h2} mb-3`}>নতুন ট্যাগ</h2>
          <form action={createTagAction} className="flex flex-col gap-3 sm:flex-row">
            <input
              name="name"
              required
              maxLength={80}
              placeholder="ট্যাগের নাম"
              className={ui.input}
              aria-label="ট্যাগের নাম"
            />
            <SubmitButton className={`${ui.btn} shrink-0`}>যোগ করুন</SubmitButton>
          </form>
        </section>
      )}

      <section className="space-y-3" aria-label="ট্যাগের তালিকা">
        {tags.length === 0 && <p className={ui.muted}>এখনো কোনো ট্যাগ নেই।</p>}
        {tags.map((tag) => (
          <div key={tag.id} className={ui.card}>
            {canEdit ? (
              <div className="space-y-3">
                <form action={updateTagAction} className="flex flex-col gap-3 sm:flex-row">
                  <input type="hidden" name="id" value={tag.id} />
                  <input
                    name="name"
                    required
                    maxLength={80}
                    defaultValue={tag.name}
                    className={ui.input}
                    aria-label="ট্যাগের নাম"
                  />
                  <SubmitButton className={`${ui.btnGhost} shrink-0`}>
                    নাম বদলান
                  </SubmitButton>
                </form>
                <form action={deleteTagAction}>
                  <input type="hidden" name="id" value={tag.id} />
                  <ConfirmSubmit
                    className={ui.btnDanger}
                    message={`"${tag.name}" ট্যাগ মুছে ফেলবেন? খবর থেকেও এটি সরে যাবে।`}
                  >
                    মুছে ফেলুন
                  </ConfirmSubmit>
                </form>
              </div>
            ) : (
              <p className="font-bold">{tag.name}</p>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
