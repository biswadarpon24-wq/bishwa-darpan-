import BreakingTicker from "@/components/site/BreakingTicker";
import PwaRegister from "@/components/site/PwaRegister";
import AdSlot from "@/components/site/AdSlot";
import SiteFooter from "@/components/site/SiteFooter";
import SiteHeader from "@/components/site/SiteHeader";
import { getCategories, getFooterPages, getSiteSettings } from "@/lib/data/site";

// পাঠকের প্রতিটি পেজের কাঠামো: হেডার, ব্রেকিং টিকার, মূল অংশ, ফুটার
export default async function SiteShell({ children }: { children: React.ReactNode }) {
  const [settings, categories, pages] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getFooterPages(),
  ]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="no-print sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-brand focus:px-4 focus:py-2 focus:text-on-brand"
      >
        মূল অংশে যান
      </a>
      <PwaRegister />
      <SiteHeader settings={settings} categories={categories} />
      <BreakingTicker />
      <div className="mx-auto w-full max-w-6xl px-4 pt-3 empty:hidden">
        <AdSlot slot="header_banner" minHeight={90} />
      </div>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {children}
      </main>
      <div className="mx-auto w-full max-w-6xl px-4 empty:hidden">
        <AdSlot slot="footer_banner" minHeight={90} />
      </div>
      <SiteFooter settings={settings} pages={pages} />
    </div>
  );
}
