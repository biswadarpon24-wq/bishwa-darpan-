import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isEditorRole } from "@/lib/roles";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "@/lib/actions/taxonomy";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import ConfirmSubmit from "@/components/admin/ConfirmSubmit";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ক্যাটাগরি" };

type Category = {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
  sort_order: number;
  is_active: boolean;
};

function CategoryFields({
  category,
  parents,
}: {
  category?: Category;
  parents: Category[];
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className={ui.label}>নাম</label>
        <input
          name="name"
          required
          maxLength={80}
          defaultValue={category?.name}
          className={ui.input}
        />
      </div>
      <div>
        <label className={ui.label}>স্লাগ (ইংরেজিতে, URL-এ ব্যবহার হয়)</label>
        <input
          name="slug"
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          placeholder="যেমন: politics"
          defaultValue={category?.slug}
          className={ui.input}
        />
      </div>
      <div>
        <label className={ui.label}>অভিভাবক ক্যাটাগরি</label>
        <select
          name="parent_id"
          defaultValue={category?.parent_id ?? ""}
          className={ui.input}
        >
          <option value="">নেই (মূল ক্যাটাগরি)</option>
          {parents
            .filter((p) => p.id !== category?.id)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </div>
      <div>
        <label className={ui.label}>ক্রম (ছোট সংখ্যা আগে আসে)</label>
        <input
          name="sort_order"
          type="number"
          defaultValue={category?.sort_order ?? 0}
          className={ui.input}
        />
      </div>
      <label className="flex min-h-11 items-center gap-2 text-base">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={category ? category.is_active : true}
          className="h-5 w-5"
        />
        সাইটে দেখান
      </label>
    </div>
  );
}

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);
  const canEdit = isEditorRole(viewer.role);

  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id, name, slug, parent_id, sort_order, is_active")
    .order("sort_order")
    .order("id");

  const categories = (data ?? []) as Category[];
  const parents = categories.filter((c) => c.parent_id === null);
  const nameById = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>ক্যাটাগরি</h1>
      <Flash ok={sp.ok} error={sp.error} />

      {canEdit ? (
        <section className={ui.card}>
          <h2 className={`${ui.h2} mb-3`}>নতুন ক্যাটাগরি</h2>
          <form action={createCategoryAction} className="space-y-4">
            <CategoryFields parents={parents} />
            <SubmitButton className={ui.btn}>যোগ করুন</SubmitButton>
          </form>
        </section>
      ) : (
        <p className={ui.muted}>ক্যাটাগরি বদলাতে পারেন শুধু সম্পাদক ও অ্যাডমিন।</p>
      )}

      <section className="space-y-3" aria-label="ক্যাটাগরির তালিকা">
        {categories.length === 0 && (
          <p className={ui.muted}>
            কোনো ক্যাটাগরি নেই। seed.sql চালানো হয়েছে কিনা দেখুন।
          </p>
        )}
        {categories.map((category) => (
          <details key={category.id} className={ui.card}>
            <summary className="cursor-pointer list-none">
              <span className="font-bold">
                {category.parent_id ? "– " : ""}
                {category.name}
              </span>
              <span className="ml-2 text-sm text-muted">
                /{category.slug}
                {category.parent_id
                  ? ` · ${nameById.get(category.parent_id) ?? ""}-এর অধীনে`
                  : ""}
                {category.is_active ? "" : " · লুকানো"}
              </span>
            </summary>

            {canEdit && (
              <div className="mt-4 space-y-3 border-t border-rule pt-4">
                <form action={updateCategoryAction} className="space-y-4">
                  <input type="hidden" name="id" value={category.id} />
                  <CategoryFields category={category} parents={parents} />
                  <SubmitButton className={ui.btn}>সংরক্ষণ</SubmitButton>
                </form>
                <form action={deleteCategoryAction}>
                  <input type="hidden" name="id" value={category.id} />
                  <ConfirmSubmit
                    className={ui.btnDanger}
                    message={`"${category.name}" ক্যাটাগরি মুছে ফেলবেন?`}
                  >
                    মুছে ফেলুন
                  </ConfirmSubmit>
                </form>
              </div>
            )}
          </details>
        ))}
      </section>
    </div>
  );
}
