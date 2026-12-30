import AdminShell from "@/components/admin/AdminShell";
import { requireStaff } from "@/lib/auth";

// এই গ্রুপের প্রতিটি অ্যাডমিন পেজ খোলার আগে লগইন ও রোল যাচাই হয়
export default async function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const viewer = await requireStaff();
  return <AdminShell viewer={viewer}>{children}</AdminShell>;
}
