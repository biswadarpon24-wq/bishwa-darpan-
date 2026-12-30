export const ROLES = [
  "super_admin",
  "admin",
  "editor",
  "sub_editor",
  "reporter",
  "photo_editor",
  "moderator",
  "ad_manager",
  "reader",
] as const;

export type AppRole = (typeof ROLES)[number];

export const roleLabels: Record<AppRole, string> = {
  super_admin: "সুপার অ্যাডমিন",
  admin: "অ্যাডমিন",
  editor: "সম্পাদক",
  sub_editor: "সহকারী সম্পাদক",
  reporter: "প্রতিবেদক",
  photo_editor: "ফটো/ভিডিও এডিটর",
  moderator: "মডারেটর",
  ad_manager: "বিজ্ঞাপন ব্যবস্থাপক",
  reader: "পাঠক",
};

type MaybeRole = AppRole | string | null | undefined;

// নিচের নিয়মগুলো ডাটাবেসের SQL ফাংশনের (is_admin, is_editor...) সঙ্গে মিল রাখে।
// আসল নিরাপত্তা ডাটাবেসের RLS-এ; এগুলো শুধু পেজ ও বোতাম দেখানোর জন্য।
export function isAdminRole(role: MaybeRole): boolean {
  return role === "super_admin" || role === "admin";
}

export function isEditorRole(role: MaybeRole): boolean {
  return role === "super_admin" || role === "admin" || role === "editor";
}

export function canWriteRole(role: MaybeRole): boolean {
  return isEditorRole(role) || role === "sub_editor" || role === "reporter";
}

export function isStaffRole(role: MaybeRole): boolean {
  return (ROLES as readonly string[]).includes(role ?? "") && role !== "reader";
}

// কে কোন রোল দিতে পারবেন
export function assignableRoles(actor: MaybeRole): AppRole[] {
  if (actor === "super_admin") return [...ROLES];
  if (actor === "admin") {
    return ROLES.filter((r) => r !== "super_admin" && r !== "admin");
  }
  return [];
}

// কে কার তথ্য বদলাতে পারবেন
export function canManageUser(actor: MaybeRole, target: MaybeRole): boolean {
  if (actor === "super_admin") return true;
  if (actor === "admin") return target !== "super_admin" && target !== "admin";
  return false;
}

// ফেজ ২: বাকি রোলের ক্ষমতা। আসল নিরাপত্তা ডাটাবেসের RLS-এ; এগুলো পেজ ও বোতাম দেখানোর জন্য।
export function isModeratorRole(role: MaybeRole): boolean {
  return isEditorRole(role) || role === "moderator";
}

export function isPhotoRole(role: MaybeRole): boolean {
  return isEditorRole(role) || role === "photo_editor";
}

export function isAdManagerRole(role: MaybeRole): boolean {
  return isAdminRole(role) || role === "ad_manager";
}

// সম্পাদক, অ্যাডমিন বা সহকারী সম্পাদক (সহকারী সম্পাদক শুধু নিজের ক্যাটাগরিতে)
export function hasPublishingRole(role: MaybeRole): boolean {
  return isEditorRole(role) || role === "sub_editor";
}
