import {
  canWriteRole,
  isAdManagerRole,
  isAdminRole,
  isEditorRole,
  isModeratorRole,
  isPhotoRole,
  type AppRole,
} from "@/lib/roles";

export type NavItem = { href: string; label: string };

export function navItemsFor(role: AppRole): NavItem[] {
  const items: NavItem[] = [{ href: "/admin", label: "ড্যাশবোর্ড" }];
  items.push({ href: "/admin/articles", label: "খবর" });
  if (canWriteRole(role)) {
    items.push({ href: "/admin/articles/new", label: "নতুন খবর" });
    items.push({ href: "/admin/cards", label: "নিউজ-কার্ড" });
    items.push({ href: "/admin/ai", label: "AI সহায়তা" });
  }
  items.push({ href: "/admin/media", label: "ছবি" });
  if (isPhotoRole(role)) {
    items.push({ href: "/admin/galleries", label: "গ্যালারি" });
    items.push({ href: "/admin/videos", label: "ভিডিও" });
  }
  items.push({ href: "/admin/categories", label: "ক্যাটাগরি" });
  items.push({ href: "/admin/tags", label: "ট্যাগ" });
  if (isModeratorRole(role)) {
    items.push({ href: "/admin/comments", label: "কমেন্ট" });
    items.push({ href: "/admin/corrections", label: "ভুল রিপোর্ট" });
  }
  if (isEditorRole(role)) {
    items.push({ href: "/admin/homepage", label: "হোমপেজ" });
    items.push({ href: "/admin/polls", label: "পোল" });
    items.push({ href: "/admin/pages", label: "পেজ" });
    items.push({ href: "/admin/epaper", label: "ই-পেপার" });
    items.push({ href: "/admin/newsletter", label: "নিউজলেটার" });
    items.push({ href: "/admin/push", label: "পুশ" });
    items.push({ href: "/admin/widgets", label: "উইজেট" });
    items.push({ href: "/admin/analytics", label: "অ্যানালিটিক্স" });
    items.push({ href: "/admin/backup", label: "ব্যাকআপ" });
  }
  if (isAdManagerRole(role)) {
    items.push({ href: "/admin/ads", label: "বিজ্ঞাপন" });
  }
  if (isAdminRole(role)) {
    items.push({ href: "/admin/settings", label: "সেটিংস" });
    items.push({ href: "/admin/users", label: "ব্যবহারকারী" });
    items.push({ href: "/admin/donations", label: "সহায়তা/দান" });
    items.push({ href: "/admin/audit", label: "অডিট" });
    items.push({ href: "/admin/launch", label: "লঞ্চ চেকলিস্ট" });
  }
  items.push({ href: "/admin/security", label: "নিরাপত্তা" });
  return items;
}
