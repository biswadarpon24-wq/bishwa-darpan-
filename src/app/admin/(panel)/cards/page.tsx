import { requireStaff } from "@/lib/auth";
import { getSiteSettings } from "@/lib/data/site";
import { mediaUrl } from "@/lib/media";
import { siteConfig } from "@/lib/site-config";
import CardMaker from "@/components/admin/CardMaker";
import { ui } from "@/components/admin/ui";

export const metadata = { title: "নিউজ-কার্ড" };

export default async function CardsPage() {
  await requireStaff();
  const settings = await getSiteSettings();
  const logo = mediaUrl(settings.logo_path) ?? siteConfig.logo;

  return (
    <div className="space-y-4">
      <h1 className={ui.h1}>নিউজ-কার্ড তৈরি</h1>
      <p className={ui.muted}>
        শিরোনাম লিখে ছবি বাছলে ফেসবুক, স্টোরি বা রিলসের জন্য কার্ড তৈরি হয়। কার্ড ব্রাউজারেই আঁকা হয়, তাই ফোনেই কাজ করে।
      </p>
      <CardMaker siteName={settings.name} logoUrl={logo} />
    </div>
  );
}
