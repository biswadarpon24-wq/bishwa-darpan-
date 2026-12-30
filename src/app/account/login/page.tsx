import Link from "next/link";
import { redirect } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import ReaderAuthForm from "@/components/site/ReaderAuthForm";
import { getViewer } from "@/lib/auth";

export const metadata = { title: "পাঠকের লগইন", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ReaderLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [sp, viewer] = await Promise.all([searchParams, getViewer()]);
  if (viewer) redirect("/account");

  return (
    <SiteShell>
      <div className="mx-auto max-w-sm py-6">
        <h1 className="mb-4 border-t-[3px] border-brand pt-3 text-3xl font-bold">লগইন</h1>
        <ReaderAuthForm mode="login" initialError={sp.error} />
        <p className="mt-4 text-sm">
          অ্যাকাউন্ট নেই?{" "}
          <Link href="/account/signup" className="font-medium text-brand underline">
            সাইন-আপ করুন
          </Link>
        </p>
      </div>
    </SiteShell>
  );
}
