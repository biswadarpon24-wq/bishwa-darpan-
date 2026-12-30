import Link from "next/link";
import { redirect } from "next/navigation";
import SiteShell from "@/components/site/SiteShell";
import ReaderAuthForm from "@/components/site/ReaderAuthForm";
import { getViewer } from "@/lib/auth";

export const metadata = { title: "পাঠকের সাইন-আপ", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ReaderSignupPage() {
  const viewer = await getViewer();
  if (viewer) redirect("/account");

  return (
    <SiteShell>
      <div className="mx-auto max-w-sm py-6">
        <h1 className="mb-4 border-t-[3px] border-brand pt-3 text-3xl font-bold">নতুন অ্যাকাউন্ট</h1>
        <p className="mb-4 text-sm text-muted">
          অ্যাকাউন্ট থাকলে খবর সংরক্ষণ, পছন্দের বিভাগ ফলো ও কমেন্ট করা যাবে।
        </p>
        <ReaderAuthForm mode="signup" />
        <p className="mt-4 text-sm">
          আগেই অ্যাকাউন্ট আছে?{" "}
          <Link href="/account/login" className="font-medium text-brand underline">
            লগইন করুন
          </Link>
        </p>
      </div>
    </SiteShell>
  );
}
