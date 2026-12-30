"use server";

import { requireStaff, type Viewer } from "@/lib/auth";
import { createAdminClient, hasAdminClient } from "@/lib/supabase/admin";
import {
  ROLES,
  assignableRoles,
  canManageUser,
  isAdminRole,
  type AppRole,
} from "@/lib/roles";
import { back, str } from "@/lib/actions/helpers";

const USERS = "/admin/users";

async function requireAdminViewer(): Promise<Viewer> {
  const viewer = await requireStaff();
  if (!isAdminRole(viewer.role)) {
    back(USERS, "error", "এই কাজের অনুমতি আপনার নেই");
  }
  if (!hasAdminClient()) {
    back(USERS, "error", "SUPABASE_SECRET_KEY সেট করা নেই (Netlify-র Environment variables দেখুন)");
  }
  return viewer;
}

function parseRole(value: string): AppRole | null {
  return (ROLES as readonly string[]).includes(value) ? (value as AppRole) : null;
}

export async function createUserAction(formData: FormData): Promise<void> {
  const viewer = await requireAdminViewer();

  const email = str(formData, "email").toLowerCase();
  const fullName = str(formData, "full_name");
  const password = String(formData.get("password") ?? "");
  const role = parseRole(str(formData, "role"));

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    back(USERS, "error", "সঠিক ইমেইল দিন");
  }
  if (fullName.length < 1 || fullName.length > 100) {
    back(USERS, "error", "নাম দিন (১০০ অক্ষরের মধ্যে)");
  }
  if (password.length < 10) {
    back(USERS, "error", "পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে");
  }
  if (!role || !assignableRoles(viewer.role).includes(role)) {
    back(USERS, "error", "এই রোল দেওয়ার অনুমতি আপনার নেই");
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) {
    const taken = /already|registered|exists/i.test(error?.message ?? "");
    back(USERS, "error", taken ? "এই ইমেইলে অ্যাকাউন্ট আগেই আছে" : "অ্যাকাউন্ট তৈরি করা যায়নি");
  }

  const { error: profileError } = await admin
    .from("profiles")
    .update({ role, full_name: fullName })
    .eq("id", data.user.id);
  if (profileError) {
    back(USERS, "error", "অ্যাকাউন্ট তৈরি হয়েছে, কিন্তু রোল বসানো যায়নি। তালিকা থেকে রোল ঠিক করুন");
  }

  back(USERS, "ok", "নতুন কর্মী যোগ হয়েছে");
}

export async function updateUserAction(formData: FormData): Promise<void> {
  const viewer = await requireAdminViewer();

  const id = str(formData, "id");
  const newRole = parseRole(str(formData, "role"));
  const isActive = formData.get("is_active") === "on";

  if (!id || !newRole) back(USERS, "error", "তথ্য ঠিক নয়");
  if (id === viewer.id) {
    back(USERS, "error", "নিজের রোল বা অবস্থা এখান থেকে বদলানো যাবে না");
  }

  const admin = createAdminClient();
  const { data: target } = await admin
    .from("profiles")
    .select("role, is_active")
    .eq("id", id)
    .maybeSingle();
  if (!target) back(USERS, "error", "ব্যবহারকারী পাওয়া যায়নি");

  if (!canManageUser(viewer.role, target.role)) {
    back(USERS, "error", "এই ব্যবহারকারীকে বদলানোর অনুমতি আপনার নেই");
  }
  if (!assignableRoles(viewer.role).includes(newRole)) {
    back(USERS, "error", "এই রোল দেওয়ার অনুমতি আপনার নেই");
  }

  const { error } = await admin
    .from("profiles")
    .update({ role: newRole, is_active: isActive })
    .eq("id", id);
  if (error) back(USERS, "error", "সংরক্ষণ করা যায়নি");

  // নিষ্ক্রিয় করলে লগইনও আটকে দেওয়া হয়
  if (target.is_active !== isActive) {
    await admin.auth.admin.updateUserById(id, {
      ban_duration: isActive ? "none" : "876000h",
    });
  }

  back(USERS, "ok", "ব্যবহারকারীর তথ্য হালনাগাদ হয়েছে");
}

export async function resetPasswordAction(formData: FormData): Promise<void> {
  const viewer = await requireAdminViewer();

  const id = str(formData, "id");
  const password = String(formData.get("password") ?? "");
  if (!id) back(USERS, "error", "ব্যবহারকারী পাওয়া যায়নি");
  if (id === viewer.id) {
    back(USERS, "error", "নিজের পাসওয়ার্ড \"নিরাপত্তা\" পেজ থেকে বদলান");
  }
  if (password.length < 10) {
    back(USERS, "error", "পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে");
  }

  const admin = createAdminClient();
  const { data: target } = await admin
    .from("profiles")
    .select("role")
    .eq("id", id)
    .maybeSingle();
  if (!target) back(USERS, "error", "ব্যবহারকারী পাওয়া যায়নি");
  if (!canManageUser(viewer.role, target.role)) {
    back(USERS, "error", "এই ব্যবহারকারীর পাসওয়ার্ড বদলানোর অনুমতি আপনার নেই");
  }

  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) back(USERS, "error", "পাসওয়ার্ড বদলানো যায়নি");

  back(USERS, "ok", "নতুন পাসওয়ার্ড বসানো হয়েছে");
}

// সহকারী সম্পাদকের ক্যাটাগরি নির্ধারণ: তিনি শুধু এই ক্যাটাগরির খবর অনুমোদন ও প্রকাশ করতে পারবেন
export async function setEditorCategoriesAction(formData: FormData): Promise<void> {
  const viewer = await requireAdminViewer();
  const id = str(formData, "id");
  if (!id) back(USERS, "error", "ব্যবহারকারী পাওয়া যায়নি");

  const ids = formData
    .getAll("category")
    .map((v) => Number.parseInt(String(v), 10))
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 60);

  const admin = createAdminClient();
  const { data: target } = await admin.from("profiles").select("role").eq("id", id).maybeSingle();
  if (!target || target.role !== "sub_editor") {
    back(USERS, "error", "ক্যাটাগরি দেওয়া যায় শুধু সহকারী সম্পাদককে");
  }
  if (!canManageUser(viewer.role, target.role)) {
    back(USERS, "error", "এই ব্যবহারকারীকে বদলানোর অনুমতি আপনার নেই");
  }

  await admin.from("editor_categories").delete().eq("user_id", id);
  if (ids.length > 0) {
    const { error } = await admin
      .from("editor_categories")
      .insert(ids.map((category_id) => ({ user_id: id, category_id })));
    if (error) back(USERS, "error", "সংরক্ষণ করা যায়নি");
  }
  back(USERS, "ok", "সহকারী সম্পাদকের ক্যাটাগরি সংরক্ষিত হয়েছে");
}
