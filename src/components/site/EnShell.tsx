import Link from "next/link";
import Logo from "@/components/layout/Logo";
import { getSiteSettings } from "@/lib/data/site";
import { mediaUrl } from "@/lib/media";

// ইংরেজি সংস্করণের কাঠামো: সহজ হেডার ও ফুটার, বাংলা সংস্করণে ফেরার লিংক সহ
export default async function EnShell({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  return (
    <div lang="en" className="flex min-h-dvh flex-col">
      <header className="no-print border-b-4 border-brand bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Logo logoUrl={mediaUrl(settings.logo_path)} name={settings.name} />
          <nav aria-label="Language" className="flex gap-4 text-sm font-medium">
            <Link href="/en" className="hover:text-brand">
              English home
            </Link>
            <Link href="/" lang="bn" className="hover:text-brand">
              বাংলা সংস্করণ
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="no-print mt-10 bg-black text-white">
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm">
          <p className="font-headline text-xl font-bold">{settings.name}</p>
          <p className="mt-1 text-white/80">
            English translations are selected stories from our Bengali edition. The Bengali original is the primary version.
          </p>
        </div>
      </footer>
    </div>
  );
}
