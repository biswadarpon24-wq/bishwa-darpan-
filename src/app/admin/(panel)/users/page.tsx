import { requireStaff } from "@/lib/auth";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import {
  assignableRoles,
  canManageUser,
  isAdminRole,
  roleLabels,
  type AppRole,
} from "@/lib/roles";
import {
  createUserAction,
  resetPasswordAction,
  setEditorCategoriesAction,
  updateUserAction,
} from "@/lib/actions/users";
import Flash from "@/components/admin/Flash";
import SubmitButton from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "ব্যবহারকারী" };

type ProfileRow = {
  id: string;
  full_name: string | null;
  role: AppRole;
  is_active: boolean;
};

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const [viewer, sp] = await Promise.all([requireStaff(), searchParams]);

  if (!isAdminRole(viewer.role)) {
    return (
      <div className="space-y-4">
        <h1 className={ui.h1}>ব্যবহারকারী</h1>
        <p className={ui.muted}>এই পেজ শুধু অ্যাডমিনদের জন্য।</p>
      </div>
    );
  }

  if (!hasAdminClient()) {
    return (
      <div className="space-y-4">
        <h1 className={ui.h1}>ব্যবহারকারী</h1>
        <p className="rounded-md border border-brand bg-brand/10 px-4 py-3 text-sm text-brand-dark">
          কর্মী ব্যবস্থাপনা চালু করতে Netlify-র Environment variables-এ
          SUPABASE_SECRET_KEY যোগ করে সাইট আবার ডিপ্লয় করুন (নির্দেশ .env.example
          ফাইলে আছে)।
        </p>
      </div>
    );
  }

  const admin = createAdminClient();
  const [authList, profileList] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 200 }),
    admin
      .from("profiles")
      .select("id, full_name, role, is_active, created_at")
      .order("created_at"),
  ]);

  const emailById = new Map(
    (authList.data?.users ?? []).map((u) => [u.id, u.email ?? ""]),
  );
  const profiles = (profileList.data ?? []) as ProfileRow[];
  const roleOptions = assignableRoles(viewer.role);

  // সহকারী সম্পাদকের ক্যাটাগরি
  const [{ data: catRows }, { data: ecRows }] = await Promise.all([
    admin.from("categories").select("id, name").order("sort_order").order("id"),
    admin.from("editor_categories").select("user_id, category_id"),
  ]);
  const allCategories = (catRows ?? []) as { id: number; name: string }[];
  const assignedByUser = new Map<string, Set<number>>();
  for (const row of (ecRows ?? []) as { user_id: string; category_id: number }[]) {
    if (!assignedByUser.has(row.user_id)) assignedByUser.set(row.user_id, new Set());
    assignedByUser.get(row.user_id)?.add(row.category_id);
  }

  return (
    <div className="space-y-6">
      <h1 className={ui.h1}>ব্যবহারকারী</h1>
      <Flash ok={sp.ok} error={sp.error} />

      <section className={ui.card}>
        <h2 className={`${ui.h2} mb-3`}>নতুন কর্মী যোগ করুন</h2>
        <form action={createUserAction} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={ui.label}>নাম</label>
              <input name="full_name" required maxLength={100} className={ui.input} />
            </div>
            <div>
              <label className={ui.label}>ইমেইল</label>
              <input
                name="email"
                type="email"
                required
                autoComplete="off"
                className={ui.input}
              />
            </div>
            <div>
              <label className={ui.label}>প্রাথমিক পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)</label>
              <input
                name="password"
                type="password"
                minLength={10}
                required
                autoComplete="new-password"
                className={ui.input}
              />
            </div>
            <div>
              <label className={ui.label}>রোল</label>
              <select name="role" defaultValue="reporter" className={ui.input}>
                {roleOptions.map((role) => (
                  <option key={role} value={role}>
                    {roleLabels[role]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <p className={ui.muted}>
            পাসওয়ার্ডটি নিরাপদ উপায়ে কর্মীকে জানান। তিনি লগইনের পর &quot;নিরাপত্তা&quot;
            পেজ থেকে নিজের পাসওয়ার্ড বদলে ২-ধাপ যাচাই চালু করবেন।
          </p>
          <SubmitButton className={ui.btn}>কর্মী যোগ করুন</SubmitButton>
        </form>
      </section>

      <section className="space-y-3" aria-label="ব্যবহারকারীর তালিকা">
        {profiles.map((profile) => {
          const isSelf = profile.id === viewer.id;
          const manageable = !isSelf && canManageUser(viewer.role, profile.role);
          return (
            <details key={profile.id} className={ui.card}>
              <summary className="cursor-pointer list-none">
                <span className="font-bold">
                  {profile.full_name || "(নাম নেই)"}
                </span>
                <span className="ml-2 text-sm text-muted">
                  {emailById.get(profile.id)} · {roleLabels[profile.role]}
                  {profile.is_active ? "" : " · নিষ্ক্রিয়"}
                  {isSelf ? " · আপনি" : ""}
                </span>
              </summary>

              <div className="mt-4 space-y-4 border-t border-rule pt-4">
                {manageable ? (
                  <>
                    <form action={updateUserAction} className="space-y-3">
                      <input type="hidden" name="id" value={profile.id} />
                      <div>
                        <label className={ui.label}>রোল</label>
                        <select
                          name="role"
                          defaultValue={profile.role}
                          className={ui.input}
                        >
                          {roleOptions.map((role) => (
                            <option key={role} value={role}>
                              {roleLabels[role]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <label className="flex min-h-11 items-center gap-2">
                        <input
                          type="checkbox"
                          name="is_active"
                          defaultChecked={profile.is_active}
                          className="h-5 w-5"
                        />
                        অ্যাকাউন্ট সক্রিয়
                      </label>
                      <SubmitButton className={ui.btn}>সংরক্ষণ</SubmitButton>
                    </form>

                    <form
                      action={resetPasswordAction}
                      className="space-y-3 border-t border-rule pt-4"
                    >
                      <input type="hidden" name="id" value={profile.id} />
                      <div>
                        <label className={ui.label}>
                          নতুন পাসওয়ার্ড বসান (কমপক্ষে ১০ অক্ষর)
                        </label>
                        <input
                          name="password"
                          type="password"
                          minLength={10}
                          required
                          autoComplete="new-password"
                          className={ui.input}
                        />
                      </div>
                      <SubmitButton className={ui.btnGhost}>
                        পাসওয়ার্ড বদলান
                      </SubmitButton>
                    </form>

                    {profile.role === "sub_editor" && (
                      <form
                        action={setEditorCategoriesAction}
                        className="space-y-3 border-t border-rule pt-4"
                      >
                        <input type="hidden" name="id" value={profile.id} />
                        <p className="font-medium">
                          এই সহকারী সম্পাদক যে ক্যাটাগরির খবর অনুমোদন ও প্রকাশ করতে পারবেন
                        </p>
                        <ul className="grid gap-1 sm:grid-cols-2">
                          {allCategories.map((c) => (
                            <li key={c.id}>
                              <label className="flex min-h-11 items-center gap-2">
                                <input
                                  type="checkbox"
                                  name="category"
                                  value={c.id}
                                  defaultChecked={assignedByUser.get(profile.id)?.has(c.id) ?? false}
                                  className="h-5 w-5"
                                />
                                {c.name}
                              </label>
                            </li>
                          ))}
                        </ul>
                        <SubmitButton className={ui.btnGhost}>ক্যাটাগরি সংরক্ষণ</SubmitButton>
                      </form>
                    )}
                  </>
                ) : (
                  <p className={ui.muted}>
                    {isSelf
                      ? "নিজের পাসওয়ার্ড ও ২-ধাপ যাচাই \"নিরাপত্তা\" পেজ থেকে বদলান।"
                      : "এই ব্যবহারকারীকে বদলানোর অনুমতি আপনার নেই।"}
                  </p>
                )}
              </div>
            </details>
          );
        })}
      </section>
    </div>
  );
}
