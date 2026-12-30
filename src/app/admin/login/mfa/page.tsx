import { redirect } from "next/navigation";
import MfaLoginForm from "@/components/admin/MfaLoginForm";
import { getViewer } from "@/lib/auth";
import { logoutAction } from "@/lib/actions/auth";

export const metadata = { title: "২-ধাপ যাচাই" };

export default async function MfaLoginPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/admin/login");
  if (!viewer.needsMfa) redirect("/admin");

  return (
    <div className="flex min-h-dvh items-center justify-center bg-panel px-4 py-10">
      <div className="w-full max-w-sm rounded-lg border border-rule bg-paper p-6 shadow-sm">
        <h1 className="mb-2 text-center text-xl font-bold">২-ধাপ যাচাই</h1>
        <p className="mb-4 text-center text-sm text-muted">
          আপনার অথেনটিকেটর অ্যাপ খুলে বর্তমান কোডটি লিখুন।
        </p>
        <MfaLoginForm />
        <form action={logoutAction} className="mt-4 text-center">
          <button type="submit" className="text-sm text-muted underline">
            অন্য অ্যাকাউন্টে লগইন করুন
          </button>
        </form>
      </div>
    </div>
  );
}
