import Link from "next/link";
import { logoutAction } from "@/lib/actions/auth";
import { navItemsFor } from "@/lib/admin-nav";
import { roleLabels } from "@/lib/roles";
import type { Viewer } from "@/lib/auth";
import { siteConfig } from "@/lib/site-config";
import AdminNav from "./AdminNav";

export default function AdminShell({
  viewer,
  children,
}: {
  viewer: Viewer;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-panel">
      <header className="bg-black text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/admin" className="font-headline text-lg font-bold">
            {siteConfig.name}{" "}
            <span className="font-body text-sm font-normal text-white/70">
              অ্যাডমিন
            </span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden sm:inline">
              {viewer.fullName || viewer.email} · {roleLabels[viewer.role]}
            </span>
            <form action={logoutAction}>
              <button
                type="submit"
                className="min-h-10 rounded-md border border-white/40 px-3 py-1.5 hover:bg-white/10"
              >
                লগআউট
              </button>
            </form>
          </div>
        </div>
        <AdminNav items={navItemsFor(viewer.role)} />
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
